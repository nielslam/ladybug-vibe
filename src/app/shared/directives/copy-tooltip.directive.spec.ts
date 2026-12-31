import { Component, ChangeDetectionStrategy } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { CopyTooltipDirective } from './copy-tooltip.directive';

@Component({
  template: ` <button [appCopyTooltip]="value">Click me</button>`,
  imports: [CopyTooltipDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
})
class TestComponent {
  value = '';
}

describe('CopyTooltipDirective', () => {
  it('should not show tooltip if value is an empty string', () => {
    const fixture = setup('');
    const button = fixture.debugElement.query(By.css('button'));
    const directive = button.injector.get(CopyTooltipDirective);
    button.nativeElement.click();
    expect(directive.isShown).toBeFalse();
    expect(document.querySelector('.lb-copy-bubble')).toBeNull();
  });

  it('should show tooltip if value is not an empty string, and hide it after 2 seconds', fakeAsync(() => {
    const fixture = setup('Some value');
    const button = fixture.debugElement.query(By.css('button'));
    const directive = button.injector.get(CopyTooltipDirective);
    button.nativeElement.click();
    expect(directive.isShown).toBeTrue();
    expect(document.querySelector('.lb-copy-bubble')?.textContent).toBe('Copied');
    tick(2100);
    expect(directive.isShown).toBeFalse();
    expect(document.querySelector('.lb-copy-bubble')).toBeNull();
  }));
});

function setup(value: string): ComponentFixture<TestComponent> {
  const fixture: ComponentFixture<TestComponent> = TestBed.createComponent(TestComponent);
  fixture.componentInstance.value = value;
  fixture.detectChanges();
  return fixture;
}
