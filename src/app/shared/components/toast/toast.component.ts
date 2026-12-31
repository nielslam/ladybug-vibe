import { ChangeDetectionStrategy, ChangeDetectorRef, Component, inject, NgZone, OnDestroy, OnInit } from '@angular/core';
import { ClipboardModule } from '@angular/cdk/clipboard';
import { FfButton, FfModal, FfToaster, FfToasts, ToastOptions } from '@frankframework/ui-angular';
import { Subscription } from 'rxjs';
import { Toast } from '../../interfaces/toast';
import { ToastService } from '../../services/toast.service';

/**
 * Meldingen via de toaster van de UI-library (`ff-toaster` + `FfToasts`). De ToastService van Ladybug
 * blijft de ingang; dit component vertaalt elk bericht naar een library-toast. Een fout met details krijgt
 * een knop "Details" die de volledige tekst in een `ff-modal` toont (met kopiëren).
 */
@Component({
  selector: 'app-toast',
  templateUrl: './toast.component.html',
  styleUrls: ['./toast.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ClipboardModule, FfToaster, FfModal, FfButton],
})
export class ToastComponent implements OnInit, OnDestroy {
  selected?: Toast;
  detailsOpen = false;
  justCopied = false;

  private subscriptions: Subscription = new Subscription();
  private toastService = inject(ToastService);
  private toasts = inject(FfToasts);
  private ngZone = inject(NgZone);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    const toastSubscription = this.toastService.toastObservable.subscribe((toast: Toast): void => {
      this.ngZone.run(() => this.show(toast));
    });
    this.subscriptions.add(toastSubscription);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  show(toast: Toast): number {
    return this.toasts.show(ToastComponent.toOptions(toast, () => this.showDetailedErrorMessages(toast)));
  }

  showDetailedErrorMessages(toast: Toast): void {
    this.selected = toast;
    this.detailsOpen = true;
    this.cdr.markForCheck();
  }

  copyToClipboard(): void {
    this.justCopied = true;
    setTimeout(() => {
      this.justCopied = false;
      this.cdr.markForCheck();
    }, 2000);
  }

  static toOptions(toast: Toast, openDetails: () => void): ToastOptions {
    const options: ToastOptions = { status: ToastComponent.status(toast.type), title: toast.message };
    if (toast.toastCallback) {
      const callback = toast.toastCallback;
      options.action = { label: callback.buttonText, onAction: () => callback.callback() };
    } else if (toast.detailed) {
      options.action = { label: 'Details', onAction: openDetails };
    }
    if (toast.type === 'info' || toast.type === 'success') {
      options.duration = 3000;
    } else if (toast.type === 'warning' || toast.type === 'long-success') {
      options.duration = 8000;
    } else if (toast.type === 'danger') {
      options.duration = 0;
    }
    return options;
  }

  private static status(type: string): ToastOptions['status'] {
    switch (type) {
      case 'danger': {
        return 'error';
      }
      case 'warning': {
        return 'warning';
      }
      case 'success':
      case 'long-success': {
        return 'success';
      }
      default: {
        return 'info';
      }
    }
  }
}
