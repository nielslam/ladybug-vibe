import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FfButton, FfTag } from '@frankframework/ui-angular';
import { HierarchicalCheckpoint, HierarchicalReport } from '../../shared/interfaces/hierarchical-report';
import { buildFlow, countSteps, FlowDetail, FlowStep } from './flow-model';

/**
 * Flow: het rapport als tijdlijn van stappen (pipeline → pipes → senders), met per stap de invoer en
 * uitvoer naast elkaar. Sessiesleutels en info staan ingeklapt; fouten springen eruit en staan open.
 */
@Component({
  selector: 'app-report-flow',
  templateUrl: './report-flow.component.html',
  styleUrl: './report-flow.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, FfTag, FfButton],
})
export class ReportFlowComponent {
  readonly report = input.required<HierarchicalReport>();
  /** Open deze checkpoint in de Inspect-weergave (boom + editor). */
  readonly inspect = output<HierarchicalCheckpoint>();

  protected readonly steps = computed(() => buildFlow(this.report()));
  protected readonly counts = computed(() => countSteps(this.steps()));
  private readonly collapsed = signal<Set<string>>(new Set());
  private readonly detailsOpen = signal<Set<string>>(new Set());
  private readonly fullValues = signal<Set<string>>(new Set());

  protected isCollapsed(step: FlowStep): boolean {
    return this.collapsed().has(step.id);
  }

  protected toggle(step: FlowStep): void {
    this.collapsed.update((set) => toggled(set, step.id));
  }

  protected detailsShown(step: FlowStep): boolean {
    return this.detailsOpen().has(step.id);
  }

  protected toggleDetails(step: FlowStep): void {
    this.detailsOpen.update((set) => toggled(set, step.id));
  }

  protected isFull(key: string): boolean {
    return this.fullValues().has(key);
  }

  protected toggleFull(key: string): void {
    this.fullValues.update((set) => toggled(set, key));
  }

  protected isLong(value: string | null): boolean {
    return (value ?? '').length > 600 || (value ?? '').split('\n').length > 10;
  }

  protected detailSummary(details: FlowDetail[]): string {
    const count = (group: FlowDetail['group']): number => details.filter((d) => d.group === group).length;
    const parts: string[] = [];
    const session = count('session');
    const info = count('info');
    const out = count('output');
    const other = count('input');
    if (session) parts.push(`${session} session ${session === 1 ? 'key' : 'keys'}`);
    if (out) parts.push(`${out} output ${out === 1 ? 'value' : 'values'}`);
    if (other) parts.push(`${other} input ${other === 1 ? 'value' : 'values'}`);
    if (info) parts.push(`${info} info`);
    return parts.join(' · ');
  }

  protected kindLabel(step: FlowStep): string {
    return step.kind === 'step' ? 'Step' : step.kind[0].toUpperCase() + step.kind.slice(1);
  }

  protected expandAll(): void {
    this.collapsed.set(new Set());
  }

  protected collapseAll(): void {
    const ids = new Set<string>();
    const walk = (steps: FlowStep[]): void => {
      for (const s of steps) {
        if (s.steps.length > 0 || s.kind !== 'pipeline') ids.add(s.id);
        walk(s.steps);
      }
    };
    walk(this.steps());
    // De bovenste pipeline blijft open, anders zie je niets.
    for (const top of this.steps()) ids.delete(top.id);
    this.collapsed.set(ids);
  }
}

function toggled(set: Set<string>, id: string): Set<string> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}
