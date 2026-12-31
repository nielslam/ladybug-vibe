import { ChangeDetectorRef, Component, inject, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FfButton, FfIconButton, FfSegmentedControl, FfTag } from '@frankframework/ui-angular';
import { LayoutModeService } from '../shared/services/layout-mode.service';
import { ReportFlowComponent } from '../report/report-flow/report-flow.component';
import { buildFlow } from '../report/report-flow/flow-model';
import { HierarchicalCheckpoint } from '../shared/interfaces/hierarchical-report';
import { TestResult } from '../shared/interfaces/test-result';
import { TestReportsService } from '../test/test-reports.service';
import { DebugTabService } from './debug-tab.service';
import { ToastService } from '../shared/services/toast.service';
import { HttpService } from '../shared/services/http.service';
import { View } from '../shared/interfaces/view';
import { catchError, Subject } from 'rxjs';
import { ErrorHandling } from '../shared/classes/error-handling.service';
import { DebugReportComponent } from '../report/debug-report.component/debug-report.component';
import { HierarchicalReport } from '../shared/interfaces/hierarchical-report';
import { ActivatedRoute } from '@angular/router';
import { MetadataFilter, TabService } from '../shared/services/tab.service';
import { FilterService } from '../shared/services/filter.service';
import { DebugTableWithControlsComponent } from './debug-table-with-controls/debug-table-with-controls.component';

@Component({
  selector: 'app-debug',
  templateUrl: './debug.component.html',
  styleUrls: ['./debug.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    DebugTableWithControlsComponent,
    DebugReportComponent,
    ReportFlowComponent,
    FfTag,
    FfButton,
    FfIconButton,
    FfSegmentedControl,
    DatePipe,
    RouterLink,
  ],
})
export class DebugComponent implements OnInit {
  @ViewChild('reportComponent') customReportComponent!: DebugReportComponent;
  currentView?: View;
  views?: View[];

  protected reportClosedSubject = new Subject<boolean>();
  protected layout = inject(LayoutModeService);
  /** De geopende run in de eenvoudige weergave. */
  protected openedReport?: HierarchicalReport;
  protected mode: 'flow' | 'inspect' = 'flow';
  protected readonly modeOptions = [
    { value: 'flow', label: 'Flow' },
    { value: 'inspect', label: 'Inspect' },
  ];
  protected rerunResult?: TestResult;
  protected busy = false;
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);
  private testReportsService = inject(TestReportsService);
  private debugTab = inject(DebugTabService);
  private httpService = inject(HttpService);
  private toastService = inject(ToastService);
  private errorHandler = inject(ErrorHandling);
  private tabService = inject(TabService);
  private filterService = inject(FilterService);
  private route = inject(ActivatedRoute);

  ngOnInit(): void {
    const urlFilters: MetadataFilter[] = this.tabService.routeGetFilters(this.route.snapshot);
    this.filterService.setUrlFilters(urlFilters);
    console.log('Initialized URL filters from route:');
    for (const urlFilter of urlFilters) {
      console.log(`  ${urlFilter.metadataName}=${urlFilter.value}`);
    }
    this.retrieveViews();
    this.tabService.visitDebugTab(this.route.snapshot);
  }

  protected addReportToTree(report: HierarchicalReport): void {
    if (!this.layout.advanced() && this.openedReport) {
      // Eenvoudig: één run tegelijk; de boom volgt de geopende run.
      this.customReportComponent.closeEntireTree();
    }
    this.openedReport = report;
    this.rerunResult = undefined;
    this.customReportComponent.addReport(report);
    this.cdr.markForCheck();
  }

  protected onReportClosed(): void {
    this.openedReport = undefined;
    this.rerunResult = undefined;
    this.reportClosedSubject.next(true);
    this.cdr.markForCheck();
  }

  protected closeReport(): void {
    this.customReportComponent.closeEntireTree();
  }

  protected setMode(value: unknown): void {
    this.mode = value === 'inspect' ? 'inspect' : 'flow';
  }

  protected inspectCheckpoint(checkpoint: HierarchicalCheckpoint): void {
    this.mode = 'inspect';
    this.cdr.markForCheck();
    setTimeout(() => this.customReportComponent.selectCheckpoint(checkpoint.uid));
  }

  protected adapterOf(report: HierarchicalReport): string {
    const name = report.name.replace(/^Pipeline /, '');
    return name.slice(name.lastIndexOf('/') + 1);
  }

  protected configurationOf(report: HierarchicalReport): string {
    const name = report.name.replace(/^Pipeline /, '');
    const slash = name.lastIndexOf('/');
    return slash === -1 ? 'Run' : `${name.slice(0, slash)} · run ${report.storageId}`;
  }

  protected reportStatus(report: HierarchicalReport): string {
    const outcome = buildFlow(report)[0]?.outcome;
    return outcome === 'error' ? 'Failed' : outcome === 'ok' ? 'Succeeded' : 'Unfinished';
  }

  protected reportTone(report: HierarchicalReport): 'success' | 'error' | 'warning' {
    const outcome = buildFlow(report)[0]?.outcome;
    return outcome === 'error' ? 'error' : outcome === 'ok' ? 'success' : 'warning';
  }

  protected saveAsTest(report: HierarchicalReport): void {
    this.busy = true;
    this.httpService
      .copyReport({ [report.storageName]: [report.storageId] }, 'Test')
      .pipe(catchError(this.errorHandler.handleError()))
      .subscribe({
        next: () => {
          this.testReportsService.getReports();
          this.toastService.showSuccess('Saved as test', {
            buttonText: 'Go to Tests',
            callback: () => this.router.navigate(['/test']),
          });
        },
        complete: () => {
          this.busy = false;
          this.cdr.markForCheck();
        },
      });
  }

  protected rerun(report: HierarchicalReport): void {
    this.busy = true;
    this.rerunResult = undefined;
    this.httpService
      .runReport(report.storageName, report.storageId)
      .pipe(catchError(this.errorHandler.handleError()))
      .subscribe({
        next: (result: TestResult) => {
          this.rerunResult = result;
          this.debugTab.refreshTable({ displayToast: false });
        },
        complete: () => {
          this.busy = false;
          this.cdr.markForCheck();
        },
      });
  }

  protected onViewChange(view: View): void {
    this.currentView = view;
    this.retrieveErrorsAndWarnings();
    this.filterService.setCurrentView(this.currentView);
  }

  private retrieveViews(): void {
    this.httpService
      .getViews()
      .pipe(catchError(this.errorHandler.handleError()))
      .subscribe({
        next: (views: View[]) => {
          this.views = views;
          if (!this.currentView) {
            this.onViewChange(this.views.find((v: View) => v.defaultView)!);
          }
        },
      });
  }

  private retrieveErrorsAndWarnings(): void {
    if (this.currentView) {
      this.httpService
        .getWarningsAndErrors(this.currentView.storageName)
        .pipe(catchError(this.errorHandler.handleError()))
        .subscribe({
          next: (value: string | undefined): void => {
            if (value) {
              this.showErrorsAndWarnings(value);
            }
          },
        });
    }
  }

  private showErrorsAndWarnings(value: string): void {
    if (value.length > this.toastService.TOASTER_LINE_LENGTH) {
      const errorSnippet: string = value.slice(0, Math.max(0, this.toastService.TOASTER_LINE_LENGTH)).trim();
      this.toastService.showDanger(`${errorSnippet}...`, value);
    } else {
      this.toastService.showDanger(value, value);
    }
  }
}
