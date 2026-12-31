import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  inject,
  Input,
  OnDestroy,
  OnInit,
  Output,
  ViewChild,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { FfButton, FfEmptyState, FfSegmentedControl, FfTextInput } from '@frankframework/ui-angular';
import { FilterService, TableData } from '../../shared/services/filter.service';
import {
  formatCompactTime,
  isTypingTarget,
  middleTruncate,
  moveIndex,
  parseTimestamp,
  quickFilter,
  statusTone,
  StatusTone,
} from '../../shared/util/ux-util';

interface Run {
  storageId: number;
  adapter: string;
  configuration: string;
  status: string;
  tone: StatusTone;
  endTime: string;
  relative: string;
  duration: string;
  correlationId: string;
  fields: Record<string, string>;
  checked: boolean;
}

/**
 * Rustige lijst van runs (de eenvoudige weergave van de rapporttabel): status, adapter, hoe lang geleden
 * en duur. Ids staan klein eronder. Zoeken, "alleen fouten" en selecteren (om te vergelijken).
 */
@Component({
  selector: 'app-run-list',
  templateUrl: './run-list.component.html',
  styleUrl: './run-list.component.css',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FfTextInput, FfSegmentedControl, FfButton, FfEmptyState],
})
export class RunListComponent implements OnInit, OnDestroy {
  @Input() openedStorageId: number | null = null;
  @Output() openRun = new EventEmitter<number>();
  @Output() checkedStorageIds = new EventEmitter<string[]>();

  protected runs: Run[] = [];
  protected loaded = false;
  protected query = '';
  protected show: 'all' | 'errors' = 'all';
  protected cursor = -1;
  protected readonly showOptions = [
    { value: 'all', label: 'All' },
    { value: 'errors', label: 'Errors' },
  ];

  @ViewChild('search') private search?: ElementRef<HTMLInputElement>;
  private filterService = inject(FilterService);
  private cdr = inject(ChangeDetectorRef);
  private host = inject(ElementRef<HTMLElement>);
  private subscription?: Subscription;
  private columnNames: string[] = [];

  ngOnInit(): void {
    this.subscription = this.filterService.tableData$.subscribe((data) => {
      if (data !== undefined) this.setData(data);
    });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  private setData(data: TableData): void {
    this.columnNames = data.columns.map((c) => c.name);
    const now = new Date();
    this.runs = data.rows.map((fields) => {
      const name = (fields['name'] ?? '').replace(/^Pipeline /, '');
      const slash = name.lastIndexOf('/');
      const time = parseTimestamp(fields['endTime']);
      return {
        storageId: +fields['storageId'],
        adapter: slash === -1 ? name : name.slice(slash + 1),
        configuration: slash === -1 ? '' : name.slice(0, slash),
        status: fields['status'] ?? '',
        tone: statusTone(fields['status']),
        endTime: (fields['endTime'] ?? '').replace(/\.\d+$/, ''),
        relative: time ? formatCompactTime(time, now) : '',
        duration: fields['duration'] ? `${fields['duration']} ms` : '',
        correlationId: fields['correlationId'] ?? '',
        fields,
        checked: false,
      };
    });
    this.loaded = true;
    this.cursor = -1;
    this.emitChecked();
    this.cdr.markForCheck();
  }

  protected visible(): Run[] {
    const base = this.show === 'errors' ? this.runs.filter((r) => r.tone === 'error') : this.runs;
    return quickFilter(base, this.query, (r) => this.columnNames.map((c) => r.fields[c]));
  }

  protected errorCount(): number {
    return this.runs.filter((r) => r.tone === 'error').length;
  }

  protected checkedCount(): number {
    return this.runs.filter((r) => r.checked).length;
  }

  protected setQuery(value: string): void {
    this.query = value;
    this.cursor = -1;
  }

  protected setShow(value: unknown): void {
    this.show = value === 'errors' ? 'errors' : 'all';
    this.cursor = -1;
  }

  protected open(run: Run, index: number): void {
    this.cursor = index;
    this.openRun.emit(run.storageId);
  }

  protected toggle(run: Run, event?: Event): void {
    event?.stopPropagation();
    run.checked = !run.checked;
    this.emitChecked();
  }

  protected clearSelection(): void {
    for (const run of this.runs) run.checked = false;
    this.emitChecked();
  }

  protected short(value: string): string {
    return middleTruncate(value, 44);
  }

  private emitChecked(): void {
    this.checkedStorageIds.emit(
      this.runs
        .filter((r) => r.checked)
        .map((r) => r.storageId)
        .sort((a, b) => a - b)
        .map(String),
    );
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    const host = this.host.nativeElement as HTMLElement;
    if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
    if (!host.isConnected || host.offsetParent === null || document.querySelector('dialog[open]')) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (event.key !== '/' && target?.closest('ng-simple-tree, [role="tree"], [role="menu"], [role="tablist"], [role="radiogroup"]')) return;
    const runs = this.visible();
    switch (event.key) {
      case 'j':
      case 'ArrowDown': {
        this.cursor = moveIndex(this.cursor, 1, runs.length);
        break;
      }
      case 'k':
      case 'ArrowUp': {
        this.cursor = moveIndex(this.cursor, -1, runs.length);
        break;
      }
      case 'Enter':
      case 'o': {
        if (target?.closest('button, a') && !host.contains(target)) return;
        const run = runs[this.cursor];
        if (!run) return;
        this.open(run, this.cursor);
        break;
      }
      case 'x': {
        const run = runs[this.cursor];
        if (!run) return;
        this.toggle(run);
        break;
      }
      case '/': {
        this.search?.nativeElement.focus();
        break;
      }
      default: {
        return;
      }
    }
    event.preventDefault();
    this.cdr.markForCheck();
    queueMicrotask(() => host.querySelector('.run.cursor')?.scrollIntoView({ block: 'nearest' }));
  }
}
