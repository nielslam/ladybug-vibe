import {
  Component,
  EventEmitter,
  inject,
  Input,
  OnDestroy,
  OnInit,
  Output,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  ElementRef,
  HostListener,
  ViewChild,
} from '@angular/core';
import { catchError, Subscription } from 'rxjs';
import { TableCellShortenerPipe } from '../../shared/pipes/table-cell-shortener.pipe';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ErrorHandling } from '../../shared/classes/error-handling.service';
import { ShortenedTableHeaderPipe } from '../../shared/pipes/shortened-table-header.pipe';
import { ClientSettingsService } from '../../shared/services/client.settings.service';
import { Column, FilterService, TableData } from '../../shared/services/filter.service';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';
import { TitleCasePipe } from '@angular/common';
import {
  FfButton,
  FfEmptyState,
  FfTextInput,
  FfKbd,
  FfModal,
  FfTable,
  FfTableCell,
  FfTableHeaderCell,
  FfTableHeaderRow,
  FfTableRow,
  FfTag,
  SortDirection,
} from '@frankframework/ui-angular';
import {
  formatRelativeTime,
  isTypingTarget,
  middleTruncate,
  moveIndex,
  parseTimestamp,
  quickFilter,
  statusTone,
  StatusTone,
} from '../../shared/util/ux-util';

const STORAGE_ID_COLUMN_NAME = 'storageId';
const STATUS_COLUMN_NAME = 'status';
/** Kolommen met lange, technische waarden die in het midden worden ingekort (volledige waarde in de tooltip). */
const LONG_VALUE_MAX = 36;

interface RowData {
  checked: boolean;
  fields: Record<string, string>;
}

interface WorkingData {
  rows: RowData[];
  columns: Column[];
  numericMetadataNames: Set<string>;
}

@Component({
  selector: 'app-debug-table-grid',
  templateUrl: './debug-table-grid.component.html',
  styleUrls: ['./debug-table-grid.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    LoadingSpinnerComponent,
    ReactiveFormsModule,
    FormsModule,
    TableCellShortenerPipe,
    FfTable,
    FfTableHeaderRow,
    FfTableHeaderCell,
    FfTableRow,
    FfTableCell,
    ShortenedTableHeaderPipe,
    TitleCasePipe,
    FfTag,
    FfTextInput,
    FfKbd,
    FfModal,
    FfButton,
    FfEmptyState,
  ],
})
export class DebugTableGridComponent implements OnInit, OnDestroy {
  @Input() openedStorageId: number | null = null;
  @Output() clickReportWithStorageId: EventEmitter<number> = new EventEmitter<number>();
  @Output() checkedStorageIds = new EventEmitter<string[]>();

  protected dataLoaded = false;
  protected data?: WorkingData;
  protected sortColumn: string | null = null;
  protected sortDirection: SortDirection = 'none';
  protected allChecked = false;
  protected checkboxSize?: string;
  protected fontSize?: string;
  protected tableSpacing?: string;
  protected quickFilterText = '';
  protected cursorIndex = -1;
  protected shortcutsOpen = false;

  @ViewChild('quickSearchInput') private quickSearchInput?: ElementRef<HTMLInputElement>;
  private hostElement = inject(ElementRef<HTMLElement>);

  private clientSettingsService = inject(ClientSettingsService);
  private errorHandler = inject(ErrorHandling);
  private subscriptions = new Subscription();
  private filterService = inject(FilterService);
  private changeDetectorRef = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.subscribeToObservables();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  subscribeToObservables(): void {
    const tableSpacingSubscription: Subscription = this.clientSettingsService.tableSpacingObservable.subscribe({
      next: (value: number) => {
        this.setTableSpacing(value);
        this.setFontSize(value);
        this.setCheckBoxSize(value);
      },
      error: () => catchError(this.errorHandler.handleError()),
    });
    this.subscriptions.add(tableSpacingSubscription);
    const tableDataSubscription = this.filterService.tableData$.subscribe((data) => {
      if (data !== undefined) {
        this.setTableData(data);
      }
    });
    this.subscriptions.add(tableDataSubscription);
  }

  // Not called directly in production - available for Karma tests.
  setTableData(argument: TableData): void {
    this.data = {
      rows: argument.rows.map((r) => {
        return { checked: false, fields: r };
      }),
      columns: argument.columns,
      numericMetadataNames: argument.numericMetadataNames,
    };
    const storageIdColumns: Column[] = this.data.columns.filter((c) => c.name === STORAGE_ID_COLUMN_NAME);
    if (storageIdColumns.length !== 1) {
      throw new Error(`DebugTableGridComponent.set tableData(): Expected column ${STORAGE_ID_COLUMN_NAME}`);
    }
    if (!this.data.numericMetadataNames.has(STORAGE_ID_COLUMN_NAME)) {
      throw new Error(
        `DebugTableGridComponentData.set tableData(): Expected column ${STORAGE_ID_COLUMN_NAME} to be numeric`,
      );
    }
    this.reportCheckedStorageIds();
    this.dataLoaded = true;
    this.changeDetectorRef.markForCheck();
  }

  protected isAllChecked(): boolean {
    if (this.data) {
      if (this.data.rows.length === 0) {
        return false;
      }
      for (const row of this.data.rows) {
        if (row.checked === false) {
          return false;
        }
      }
      return true;
    } else {
      // Dummy return value
      return true;
    }
  }

  protected isNoneChecked(): boolean {
    if (this.data) {
      if (this.data.rows.length === 0) {
        return false;
      }
      for (const row of this.data.rows) {
        if (row.checked === true) {
          return false;
        }
      }
      return true;
    } else {
      // Dummy return value
      return true;
    }
  }

  private checkAll(value: boolean): void {
    if (this.data) {
      for (const row of this.data.rows) {
        row.checked = value;
      }
    }
    this.allChecked = value;
  }

  protected toggleCheckAll(beingCheckedEvent: Event): void {
    const beingChecked: boolean = (beingCheckedEvent.target as HTMLInputElement).checked;
    if (this.data && this.data.rows.length > 0) {
      this.checkAll(beingChecked);
      this.reportCheckedStorageIds();
    }
  }

  protected toggleCheck(row: RowData): void {
    row.checked = !row.checked;
    this.allChecked = this.isAllChecked();
    this.reportCheckedStorageIds();
  }

  protected getSelectAndOtherShownColumnNames(): string[] {
    const columnNames: string[] = this.data?.columns.map((c) => c.name) ?? [];
    return ['select', ...columnNames];
  }

  protected getSort(columnName: string): SortDirection {
    return this.sortColumn === columnName ? this.sortDirection : 'none';
  }

  protected onSortChange(columnName: string, direction: SortDirection | undefined): void {
    this.sortDirection = direction ?? 'none';
    this.sortColumn = this.sortDirection === 'none' ? null : columnName;
    this.changeDetectorRef.markForCheck();
  }

  protected getSortedRows(): RowData[] {
    const rows: RowData[] = this.data?.rows ?? [];
    const column = this.sortColumn;
    if (column === null || this.sortDirection === 'none') {
      return rows;
    }
    const factor = this.sortDirection === 'ascending' ? 1 : -1;
    return rows
      .map((row, index) => ({ row, index }))
      .sort((a, b) => {
        const result = this.compareValues(
          this.sortingDataAccessor(a.row, column),
          this.sortingDataAccessor(b.row, column),
        );
        return result === 0 ? a.index - b.index : result * factor;
      })
      .map((entry) => entry.row);
  }

  private compareValues(a: string | number | undefined, b: string | number | undefined): number {
    const aEmpty = a === undefined || a === null || a === '' || (typeof a === 'number' && Number.isNaN(a));
    const bEmpty = b === undefined || b === null || b === '' || (typeof b === 'number' && Number.isNaN(b));
    if (aEmpty || bEmpty) {
      return aEmpty === bEmpty ? 0 : aEmpty ? -1 : 1;
    }
    if (typeof a === 'number' && typeof b === 'number') {
      return a - b;
    }
    return `${a}` < `${b}` ? -1 : `${a}` > `${b}` ? 1 : 0;
  }

  sortingDataAccessor(row: RowData, columnName: string): string | number {
    if (this.data && this.data.numericMetadataNames.has(columnName)) {
      const result: number = +row.fields[columnName];
      return result;
    } else {
      return row.fields[columnName];
    }
  }

  /** Rijen na sorteren en snelzoeken; dit is wat de tabel toont. */
  protected getVisibleRows(): RowData[] {
    const columns = this.data?.columns ?? [];
    return quickFilter(this.getSortedRows(), this.quickFilterText, (row) => columns.map((c) => row.fields[c.name]));
  }

  protected onQuickFilter(text: string): void {
    this.quickFilterText = text;
    this.cursorIndex = -1;
    this.changeDetectorRef.markForCheck();
  }

  protected openRow(index: number): void {
    const row = this.getVisibleRows()[index];
    if (row) {
      this.cursorIndex = index;
      this.clickReportWithStorageId.emit(+row.fields[STORAGE_ID_COLUMN_NAME]);
    }
  }

  protected getCellKind(columnName: string): 'status' | 'time' | 'long' | 'plain' {
    if (columnName === STATUS_COLUMN_NAME) return 'status';
    if (columnName.toLowerCase().endsWith('time')) return 'time';
    if (this.data?.numericMetadataNames.has(columnName)) return 'plain';
    return 'long';
  }

  protected getTone(row: RowData): StatusTone {
    return statusTone(row.fields[STATUS_COLUMN_NAME]);
  }

  protected truncate(value: string): string {
    return middleTruncate(value, LONG_VALUE_MAX);
  }

  protected getRelativeTime(row: RowData, columnName: string): string | null {
    const date = parseTimestamp(row.fields[columnName]);
    return date ? formatRelativeTime(date) : null;
  }

  protected getCellTitle(row: RowData, column: Column): string {
    const value = this.getMetadata(row, column.name);
    return value ? `${column.label}: ${value}` : column.label;
  }

  @HostListener('document:keydown', ['$event'])
  onKeydown(event: KeyboardEvent): void {
    if (!this.data || event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) {
      return;
    }
    // Niet als de tabel niet zichtbaar is, er een modal open staat, of de focus in de rapportboom, een menu
    // of een lijst staat (die hebben hun eigen pijltjes- en Enter-toetsen).
    const host = this.hostElement.nativeElement as HTMLElement;
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (!host.isConnected || host.offsetParent === null || document.querySelector('dialog[open]')) {
      return;
    }
    const globalKey = event.key === '/' || event.key === '?';
    if (!globalKey && target?.closest('ng-simple-tree, [role="tree"], [role="menu"], [role="tablist"], [role="slider"]')) {
      return;
    }
    if (event.key === 'Enter' && target?.closest('button, a') && !host.contains(target)) {
      return;
    }
    const rows = this.getVisibleRows();
    switch (event.key) {
      case 'j':
      case 'ArrowDown': {
        this.moveCursor(1, rows.length);
        break;
      }
      case 'k':
      case 'ArrowUp': {
        this.moveCursor(-1, rows.length);
        break;
      }
      case 'Enter':
      case 'o': {
        if (this.cursorIndex < 0) return;
        this.openRow(this.cursorIndex);
        break;
      }
      case 'x': {
        const row = rows[this.cursorIndex];
        if (!row) return;
        this.toggleCheck(row);
        break;
      }
      case '/': {
        this.quickSearchInput?.nativeElement.focus();
        break;
      }
      case '?': {
        this.shortcutsOpen = true;
        break;
      }
      default: {
        return;
      }
    }
    event.preventDefault();
    this.changeDetectorRef.markForCheck();
  }

  private moveCursor(delta: number, length: number): void {
    this.cursorIndex = moveIndex(this.cursorIndex, delta, length);
    queueMicrotask(() =>
      (this.hostElement.nativeElement as HTMLElement)
        .querySelector('tr[aria-current="true"]')
        ?.scrollIntoView({ block: 'nearest' }),
    );
  }

  protected getMetadata(row: RowData, name: string): string {
    return row.fields[name] ?? '';
  }

  protected getStatusOrHighlightClass(row: RowData): string {
    let result = this.getStatusClass(row);
    // Storage id field can be converted to a number. We checked already that storageId
    // is a numeric field according to the backend.
    if (+row.fields[STORAGE_ID_COLUMN_NAME] === this.openedStorageId) {
      result = `${result} highlight`;
    }
    return result;
  }

  private getStatusClass(row: RowData): string {
    if (row.fields[STATUS_COLUMN_NAME]) {
      const status: string = row.fields[STATUS_COLUMN_NAME];
      if (status.toLowerCase() === 'success') {
        return 'statusSuccess';
      } else if (status.toLowerCase() === 'null') {
        return 'statusNull';
      } else {
        return 'statusError';
      }
    }
    return 'none';
  }

  private reportCheckedStorageIds(): void {
    if (this.data) {
      // Conversion to number is safe because we checked that column storageId
      // exists and that it is numeric according to the server.
      const checkedStorageIdsNumbers: number[] = this.data.rows
        .filter((r) => r.checked === true)
        .map((r) => +r.fields[STORAGE_ID_COLUMN_NAME]);
      checkedStorageIdsNumbers.sort((a, b) => a - b);
      this.checkedStorageIds.emit(checkedStorageIdsNumbers.map((n) => `${n}`));
    }
  }

  private setCheckBoxSize(value: number): void {
    const defaultCheckBoxSize = 13;
    this.checkboxSize = `${defaultCheckBoxSize + value}px`;
  }

  private setFontSize(value: number): void {
    const fontSizeSpacingModifier = 1.2;
    const defaultFontSize = 8;
    this.fontSize = `${defaultFontSize + value * fontSizeSpacingModifier}pt`;
  }

  private setTableSpacing(value: number): void {
    this.tableSpacing = `calc(var(--ff-space-1) + ${value * 0.25}em)`;
  }
}
