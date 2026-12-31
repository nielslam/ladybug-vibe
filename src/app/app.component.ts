import {
  ChangeDetectorRef,
  Component,
  inject,
  OnDestroy,
  OnInit,
  ViewChild,
  ChangeDetectionStrategy,
} from '@angular/core';
import { FfAppLogo, FfDocumentTabIcon, FfDocumentTabs, FfIconButton, DocumentTab } from '@frankframework/ui-angular';
import { ThemeService } from './shared/services/theme.service';
import { LayoutModeService } from './shared/services/layout-mode.service';
import { Title } from '@angular/platform-browser';
import { CompareComponent } from './compare/compare.component';
import { TestComponent } from './test/test.component';
import { TabService } from './shared/services/tab.service';
import { AppVariablesService } from './shared/services/app.variables.service';
import { catchError, Subscription } from 'rxjs';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { KEY_COMPARE, KEY_REPORT, Tab } from './shared/interfaces/tab';
import { ToastComponent } from './shared/components/toast/toast.component';
import { HttpService } from './shared/services/http.service';
import { StubStrategy } from './shared/enums/stub-strategy';
import { ErrorHandling } from './shared/classes/error-handling.service';
import { VersionService } from './shared/services/version.service';

interface OpenReportEventData {
  storageName: string;
  storageId: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink, RouterOutlet, ToastComponent, FfAppLogo, FfDocumentTabs, FfDocumentTabIcon, FfIconButton],
})
export class AppComponent implements OnInit, OnDestroy {
  @ViewChild(CompareComponent) compareComponent!: CompareComponent;
  @ViewChild(TestComponent) testComponent!: TestComponent;
  version?: string;
  title = 'ladybug';
  subscriptions: Subscription = new Subscription();

  protected tabService = inject(TabService);
  // Having this local copy lets us control when to refresh
  protected tabs: Tab[] = [];
  protected documentTabs: DocumentTab[] = [];
  protected activeKey?: string;
  protected theme = inject(ThemeService);
  protected layout = inject(LayoutModeService);
  private router = inject(Router);
  private titleService = inject(Title);
  private httpService = inject(HttpService);
  private errorHandler = inject(ErrorHandling);
  private versionService = inject(VersionService);
  private appVariablesService = inject(AppVariablesService);
  private cdr = inject(ChangeDetectorRef);

  ngOnInit(): void {
    this.fetchAndSetVersion();
    this.subscribeToServices();
    this.getStubStrategies();
    this.appVariablesService.fetchCustomReportActionButtonText();
    this.setupPostMessageBridge();
    this.setTabs(this.tabService.getTabs());
    this.subscriptions.add(
      this.router.events.pipe(filter((e) => e instanceof NavigationEnd)).subscribe(() => this.updateActiveKey()),
    );
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  async fetchAndSetVersion(): Promise<void> {
    this.version = await this.versionService.getVersion();
    this.titleService.setTitle(`Ladybug - v${this.version}`);
  }

  subscribeToServices(): void {
    const refreshSubscription: Subscription = this.tabService.refresh$.subscribe((navigation: string | null) => {
      this.setTabs(this.tabService.getTabs());
      this.doNavigation(navigation);
      this.cdr.detectChanges();
    });
    this.subscriptions.add(refreshSubscription);
  }

  hasClose(tab: Tab): boolean {
    return tab.kind === KEY_REPORT || tab.kind === KEY_COMPARE;
  }

  protected closeTab(key: string): void {
    const tab = this.tabs.find((t) => t.key === key);
    if (tab && this.hasClose(tab)) {
      this.tabService.removeTab(tab.key);
      this.cdr.detectChanges();
    }
  }

  protected selectTab(key: string | undefined): void {
    if (key !== undefined && key !== this.activeKey) {
      this.doNavigation(key);
    }
  }

  protected iconFor(key: string): string {
    const kind = this.tabs.find((t) => t.key === key)?.kind;
    switch (kind) {
      case KEY_REPORT: {
        return 'bi-file-earmark-text';
      }
      case KEY_COMPARE: {
        return 'bi-layout-split';
      }
      case 'test': {
        return 'bi-check2-square';
      }
      default: {
        return 'bi-bug';
      }
    }
  }

  private setTabs(tabs: Tab[]): void {
    this.tabs = tabs;
    this.documentTabs = tabs.map((t) => ({ id: t.key, label: t.title }));
    this.updateActiveKey();
  }

  /** De tab bij de huidige URL: dezelfde sleutel als routerLinkActive vroeger vergeleek. */
  private updateActiveKey(): void {
    const url = decodeURIComponent(this.router.url.split('?')[0]);
    const match = this.tabs.find((t) => '/' + this.tabService.keyToNavigation(t.key).path.join('/') === url);
    this.activeKey = match?.key;
    this.cdr.markForCheck();
  }

  protected doNavigation(navigation: string | null): void {
    if (navigation === null) {
      return;
    }
    const parsedNavigation = this.tabService.keyToNavigation(navigation);
    if (parsedNavigation.queryParameters === undefined) {
      this.router.navigate(parsedNavigation.path);
    } else {
      this.router.navigate(parsedNavigation.path, {
        queryParams: parsedNavigation.queryParameters,
      });
    }
  }

  private setupPostMessageBridge(): void {
    // Signal opener that Angular is ready
    if (window.opener) {
      window.opener.postMessage({ action: 'ladybug-ready' }, location.origin);
    }

    window.addEventListener('message', (event: MessageEvent) => {
      if (event.origin !== location.origin) return;
      if (typeof event.data?.action !== 'string' || !event.data.action.startsWith('ladybug-')) return;

      if (event.data?.action === 'ladybug-ping') {
        (event.source as Window)?.postMessage({ action: 'ladybug-ready' }, location.origin);
        return;
      }

      if (event.data?.action === 'ladybug-openReport') {
        const eventData = event.data as OpenReportEventData;
        this.tabService.openReportTab(eventData.storageName, eventData.storageId, 'Loading...');
      }
    });
  }

  getStubStrategies(): void {
    this.httpService
      .getStubStrategies()
      .pipe(catchError(this.errorHandler.handleError()))
      .subscribe((response: string[]) => (StubStrategy.report = response));
  }
}
