import { Component, ChangeDetectionStrategy } from '@angular/core';
import { FfSpinner } from '@frankframework/ui-angular';

@Component({
  selector: 'app-loading-spinner',
  standalone: true,
  imports: [FfSpinner],
  templateUrl: './loading-spinner.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './loading-spinner.component.css',
})
export class LoadingSpinnerComponent {}
