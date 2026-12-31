import { DOCUMENT, Directive, ElementRef, HostListener, inject, Input, OnDestroy } from '@angular/core';
import { Clipboard } from '@angular/cdk/clipboard';

/**
 * Copies the value to the clipboard on click and shows a short "Copied" bubble above the element.
 * Own implementation (no Material tooltip): the library's `ff-tooltip` is a hover hint, not a
 * confirmation after a click. The bubble is a polite live region, so screen readers announce it.
 */
@Directive({
  selector: '[appCopyTooltip]',
  providers: [Clipboard],
  standalone: true,
})
export class CopyTooltipDirective implements OnDestroy {
  @Input({ required: true, alias: 'appCopyTooltip' }) value!: string | number | null | undefined;
  readonly message = 'Copied';
  private clipboard = inject(Clipboard);
  private element: ElementRef<HTMLElement> = inject(ElementRef);
  private document = inject(DOCUMENT);
  private bubble?: HTMLElement;
  private timer?: ReturnType<typeof setTimeout>;

  @HostListener('click')
  showTooltip(): void {
    if (this.valueNotNullOrEmpty()) {
      this.clipboard.copy(String(this.value));
      this.show();
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.hide(), 2000);
    }
  }

  get isShown(): boolean {
    return this.bubble !== undefined;
  }

  ngOnDestroy(): void {
    clearTimeout(this.timer);
    this.hide();
  }

  hide(): void {
    this.bubble?.remove();
    this.bubble = undefined;
  }

  private show(): void {
    this.hide();
    const rect = this.element.nativeElement.getBoundingClientRect();
    const bubble = this.document.createElement('div');
    bubble.className = 'lb-copy-bubble';
    bubble.setAttribute('role', 'status');
    bubble.textContent = this.message;
    // Inline styles on tokens: the bubble lives in <body>, outside any component stylesheet.
    bubble.style.cssText = [
      'position: fixed',
      `left: ${rect.left + rect.width / 2}px`,
      `top: ${rect.top}px`,
      'transform: translate(-50%, calc(-100% - 4px))',
      'z-index: 1100',
      'pointer-events: none',
      'padding: 2px var(--ff-space-2, 8px)',
      'border-radius: var(--ff-radius-sm, 4px)',
      'background: var(--ff-color-text-primary, CanvasText)',
      'color: var(--ff-color-text-inverse, Canvas)',
      'font-size: var(--ff-font-size-12, 12px)',
      'white-space: nowrap',
    ].join(';');
    this.document.body.append(bubble);
    this.bubble = bubble;
  }

  private valueNotNullOrEmpty(): boolean {
    return !!this.value && this.value !== '';
  }
}
