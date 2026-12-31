import { Component, ChangeDetectionStrategy, output } from '@angular/core';
import { FfButton, FfModal } from '@frankframework/ui-angular';

/**
 * Was opened through MatDialog; now an ff-modal in the template of the parent. The parent calls `open()` and
 * listens to `closed` (true: overwrite), which replaces `afterClosed()` of the dialog.
 */
@Component({
  selector: 'app-overwrite-transformation-modal',
  standalone: true,
  imports: [FfModal, FfButton],
  templateUrl: './overwrite-transformation-modal.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './overwrite-transformation-modal.component.css',
})
export class OverwriteTransformationComponent {
  readonly closed = output<boolean>();
  protected isOpen = false;

  open(): void {
    this.isOpen = true;
  }

  onConfirm(): void {
    this.close(true);
  }

  onNoConfirm(): void {
    this.close(false);
  }

  private close(choice: boolean): void {
    if (this.isOpen) {
      this.isOpen = false;
      this.closed.emit(choice);
    }
  }
}
