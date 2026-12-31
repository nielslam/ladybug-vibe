import { Component, Input, OnInit, OnChanges, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import { ClipboardModule } from '@angular/cdk/clipboard';
import { MatTooltipModule } from '@angular/material/tooltip';

import { CopyTooltipDirective } from '../../directives/copy-tooltip.directive';
import { Report } from '../../interfaces/report';
import { Checkpoint } from '../../interfaces/checkpoint';
import { ReportUtil as ReportUtility } from '../../util/report-util';
import { HierarchicalCheckpoint, HierarchicalReport } from '../../interfaces/hierarchical-report';

// TODO: Only applicable to Checkpoint, not Report. Issue https://github.com/wearefrank/ladybug-frontend/issues/1124.
@Component({
  selector: 'app-messagecontext-table',
  templateUrl: './messagecontext-table.component.html',
  styleUrls: ['./../metadata-table/metadata-table.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ClipboardModule, MatTooltipModule, CopyTooltipDirective],
})
export class MessagecontextTableComponent implements OnInit, OnChanges {
  @Input({ required: true }) report!: Report | Checkpoint | HierarchicalReport | HierarchicalCheckpoint;
  messageContextData: [string, string][] = [];
  protected readonly ReportUtil = ReportUtility;

  ngOnInit(): void {
    this.updateMessageContextData();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.report) {
      this.updateMessageContextData();
    }
  }

  private updateMessageContextData(): void {
    const messageContext = ReportUtility.isCheckPoint(this.report) ? this.report.messageContext : null;
    this.messageContextData = messageContext ? Object.entries(messageContext) : [];
  }
}
