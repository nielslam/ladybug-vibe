import { Component, inject, Input, NgZone, OnDestroy, OnInit, output, ChangeDetectionStrategy } from '@angular/core';
import { Observable, Subscription } from 'rxjs';
import { StubStrategy } from '../../shared/enums/stub-strategy';
import { TestResult } from '../../shared/interfaces/test-result';
import { AppVariablesService } from '../../shared/services/app.variables.service';
import { ClientSettingsService } from '../../shared/services/client.settings.service';
import {
  FfButton,
  FfCheckbox,
  FfIconButton,
  FfMenu,
  FfMenuItem,
  FfMenuTrigger,
  FfSelect,
  FfTag,
  FfTooltip,
  SelectOption,
} from '@frankframework/ui-angular';

export interface ReportButtonsState {
  isReport: boolean;
  isCheckpoint: boolean;
  saveAllowed: boolean;
}

export type ButtonCommand = 'close' | 'makeNull' | 'prettify' | 'save' | 'copyReport' | 'rerun' | 'customReportAction';

export interface DownloadOptions {
  downloadReport: boolean;
  downloadXmlSummary: boolean;
}

@Component({
  selector: 'app-report-buttons',
  imports: [FfButton, FfIconButton, FfCheckbox, FfSelect, FfTag, FfMenu, FfMenuItem, FfMenuTrigger, FfTooltip],
  templateUrl: './report-buttons.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './report-buttons.css',
})
export class ReportButtons implements OnInit, OnDestroy {
  reportCommand = output<ButtonCommand>();
  checkpointStubStrategyChange = output<number>();
  reportStubStrategyChange = output<string>();
  downloadRequest = output<DownloadOptions>();
  @Input({ required: true }) state$!: Observable<ReportButtonsState>;
  @Input() originalCheckpointStubStrategy$?: Observable<number | undefined>;
  @Input({ required: true }) originalReportStubStrategy$!: Observable<string | null | undefined>;
  @Input({ required: true }) rerunResult$!: Observable<TestResult | undefined>;

  protected state: ReportButtonsState = {
    isReport: false,
    isCheckpoint: false,
    saveAllowed: false,
  };

  protected readonly StubStrategy = StubStrategy;
  /** Uitleg uit de Frank!Manual (testing/ladybug/edit en reference). */
  protected readonly reportStubHelp =
    'Stub strategy: whether calls to external systems are made when this report is rerun or run as a test. ' +
    'With a stub, Ladybug does not make the call but uses the result saved in the report, so the test does not ' +
    'depend on the external system (e.g. "Stub all senders": the database is not really accessed). ' +
    '"Never" makes the real calls. Choose it before "Save as test".';
  protected readonly checkpointStubHelp =
    'Override for this checkpoint only. "Use report level stub strategy" follows the report setting; ' +
    '"Always" uses the saved value instead of calling the system; "Never" always makes the real call.';
  protected readonly checkpointStubOptions: SelectOption[] = StubStrategy.checkpoints.map((value) => ({
    value,
    label: value,
  }));
  private cachedReportStubOptions: SelectOption[] = [];
  protected currentCheckpointStubStrategyStr?: string;
  protected currentReportStubStrategy?: string | null;
  protected rerunResult?: TestResult;
  protected metadataTableVisible = false;
  protected messageContextTableVisible = false;
  protected appVariablesService = inject(AppVariablesService);
  private clientSettingsService = inject(ClientSettingsService);
  private ngZone = inject(NgZone);
  private subscriptions = new Subscription();

  ngOnInit(): void {
    this.subscriptions.add(
      this.state$.subscribe((state) => {
        this.ngZone.run(() => {
          this.state = state;
        });
      }),
    );
    this.subscriptions.add(
      this.originalCheckpointStubStrategy$?.subscribe((checkpointStubStrategy) => {
        this.ngZone.run(() => {
          if (checkpointStubStrategy !== undefined) {
            // Martijn did not get the dropdown to work when it was filled with number values that
            // had to be shown as strings. The dropdown only deals with string representations.
            this.currentCheckpointStubStrategyStr =
              StubStrategy.checkpoints[StubStrategy.checkpointStubToIndex(checkpointStubStrategy)];
          }
        });
      }),
    );
    this.subscriptions.add(
      this.originalReportStubStrategy$.subscribe((reportStubStrategy) => {
        this.ngZone.run(() => {
          if (reportStubStrategy !== undefined) {
            this.currentReportStubStrategy = reportStubStrategy;
          }
        });
      }),
    );
    this.subscriptions.add(
      this.clientSettingsService.metadataTableVisible$.subscribe((visible) => {
        this.ngZone.run(() => (this.metadataTableVisible = visible));
      }),
    );
    this.subscriptions.add(
      this.clientSettingsService.messageContextTableVisible$.subscribe((visible) => {
        this.ngZone.run(() => (this.messageContextTableVisible = visible));
      }),
    );
    this.subscriptions.add(
      this.rerunResult$.subscribe((rerunResult) => {
        this.ngZone.run(() => (this.rerunResult = rerunResult));
      }),
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  protected close(): void {
    this.reportCommand.emit('close');
  }

  protected makeNull(): void {
    this.reportCommand.emit('makeNull');
  }

  protected prettify(): void {
    this.reportCommand.emit('prettify');
  }

  protected save(): void {
    this.reportCommand.emit('save');
  }

  protected copyReport(): void {
    this.reportCommand.emit('copyReport');
  }

  protected rerun(): void {
    this.reportCommand.emit('rerun');
  }

  protected processCustomReportAction(): void {
    this.reportCommand.emit('customReportAction');
  }

  protected onCheckpointStubStrategyChange(stubStrategyString: string): void {
    const options: string[] = [...StubStrategy.checkpoints];
    const index: number = options.indexOf(stubStrategyString);
    if (index === -1) {
      throw new Error(`ReportButtons.onCheckpointStubStrategyChange(): Unknown valu ${stubStrategyString}`);
    }
    this.checkpointStubStrategyChange.emit(StubStrategy.checkpointIndex2Stub(index));
  }

  protected onReportStubStrategyChange(reportStubStrategy: string): void {
    this.reportStubStrategyChange.emit(reportStubStrategy);
  }

  protected onDownload(downloadOptions: DownloadOptions): void {
    this.downloadRequest.emit(downloadOptions);
  }

  /** StubStrategy.report is filled at runtime; rebuild the options only when it changed. */
  protected get reportStubOptions(): SelectOption[] {
    const strategies = StubStrategy.report;
    const cached = this.cachedReportStubOptions;
    if (cached.length !== strategies.length || cached.some((option, index) => option.value !== strategies[index])) {
      this.cachedReportStubOptions = strategies.map((value) => ({ value, label: value }));
    }
    return this.cachedReportStubOptions;
  }

  protected onCheckpointStubStrategySelected(value: string | null): void {
    if (value !== null && value !== this.currentCheckpointStubStrategyStr) {
      this.currentCheckpointStubStrategyStr = value;
      this.onCheckpointStubStrategyChange(value);
    }
  }

  protected onReportStubStrategySelected(value: string | null): void {
    if (value !== null && value !== this.currentReportStubStrategy) {
      this.currentReportStubStrategy = value;
      this.onReportStubStrategyChange(value);
    }
  }

  protected onMetadataTableVisibleChange(checked: boolean): void {
    this.clientSettingsService.setMetadataTableVisible(checked);
  }

  protected onMessageContextTableVisibleChange(checked: boolean): void {
    this.clientSettingsService.setMessageContextTableVisible(checked);
  }
}
