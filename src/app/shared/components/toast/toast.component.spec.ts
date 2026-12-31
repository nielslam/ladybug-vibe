import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { FfToasts } from '@frankframework/ui-angular';
import { ToastComponent } from './toast.component';
import { ToastService } from '../../services/toast.service';
import { Toast } from '../../interfaces/toast';

describe('ToastComponent', () => {
  let component: ToastComponent;
  let fixture: ComponentFixture<ToastComponent>;
  let toasts: FfToasts;

  beforeEach(async () => {
    const mockToastService = jasmine.createSpyObj('ToastService', ['toastObservable']);
    mockToastService.toastObservable = of({
      message: 'Something failed',
      detailed: 'Detailed error message',
      type: 'danger',
    } as Toast);

    await TestBed.configureTestingModule({
      imports: [ToastComponent],
      providers: [{ provide: ToastService, useValue: mockToastService }],
    }).compileComponents();
    toasts = TestBed.inject(FfToasts);
    spyOn(toasts, 'show').and.callThrough();
    fixture = TestBed.createComponent(ToastComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('shows a library toast for each Ladybug toast', () => {
    expect(toasts.show).toHaveBeenCalledWith(
      jasmine.objectContaining({ status: 'error', title: 'Something failed', duration: 0 }),
    );
  });

  it('opens the details dialog from the Details action of an error with details', () => {
    const options = (toasts.show as jasmine.Spy).calls.mostRecent().args[0];
    expect(options.action.label).toBe('Details');
    options.action.onAction();
    expect(component.detailsOpen).toBeTrue();
    expect(component.selected?.detailed).toBe('Detailed error message');
  });
});
