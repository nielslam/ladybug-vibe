import { Component, Input, OnChanges, Output, SimpleChanges, ChangeDetectionStrategy } from '@angular/core';
import { View } from '../../interfaces/view';
import { Subject } from 'rxjs';
import { FfSelect, SelectOption } from '@frankframework/ui-angular';

@Component({
  selector: 'app-view-dropdown',
  standalone: true,
  imports: [FfSelect],
  templateUrl: './view-dropdown.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './view-dropdown.component.css',
})
export class ViewDropdownComponent implements OnChanges {
  @Output() viewChanged = new Subject<View>();
  @Input({ required: true }) views!: View[];
  @Input({ required: true }) currentView!: View;

  viewDropdownBoxWidth!: string;
  protected options: SelectOption[] = [];
  protected selectedIndex: string | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['views']) {
      this.calculateViewDropDownWidth();
      this.options = (this.views ?? []).map((view, index) => ({ value: String(index), label: view.name }));
    }
    if (changes['views'] || changes['currentView']) {
      const index = (this.views ?? []).findIndex((view) => view.name === this.currentView?.name);
      this.selectedIndex = index === -1 ? null : String(index);
    }
  }

  changeView(index: number): void {
    this.viewChanged.next(this.views[index]);
  }

  calculateViewDropDownWidth(): void {
    if (this.views) {
      let longestViewName = '';
      for (const view of this.views) {
        if (view.name.length > longestViewName.length) {
          longestViewName = view.name;
        }
      }
      // Room for the longest name plus the chevron of the select.
      this.viewDropdownBoxWidth = `calc(${longestViewName.length}ch + 3rem)`;
    }
  }
}
