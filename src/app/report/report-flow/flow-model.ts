import { HierarchicalCheckpoint, HierarchicalReport } from '../../shared/interfaces/hierarchical-report';

export type StepKind = 'pipeline' | 'pipe' | 'sender' | 'listener' | 'validator' | 'step';
export type StepOutcome = 'ok' | 'error' | 'open';

/** Een stap in de flow: een Startpoint met zijn Endpoint/Abortpoint, plus wat er tussen gebeurde. */
export interface FlowStep {
  id: string;
  kind: StepKind;
  title: string;
  fullName: string;
  className: string | null;
  input: string | null;
  output: string | null;
  outcome: StepOutcome;
  /** Losse waarden in deze stap: sessiesleutels, info, uitvoerpunten. */
  details: FlowDetail[];
  steps: FlowStep[];
  start: HierarchicalCheckpoint;
  end: HierarchicalCheckpoint | null;
}

export interface FlowDetail {
  label: string;
  group: 'session' | 'info' | 'output' | 'input';
  value: string | null;
  checkpoint: HierarchicalCheckpoint;
}

const PREFIXES: [string, StepKind][] = [
  ['Pipeline ', 'pipeline'],
  ['Pipe ', 'pipe'],
  ['Sender ', 'sender'],
  ['Listener ', 'listener'],
  ['Validator ', 'validator'],
];

function kindAndTitle(name: string): { kind: StepKind; title: string } {
  for (const [prefix, kind] of PREFIXES) {
    if (name.startsWith(prefix)) {
      return { kind, title: name.slice(prefix.length) };
    }
  }
  return { kind: 'step', title: name };
}

function shortClass(className: string | null): string | null {
  if (!className) return null;
  return className.slice(className.lastIndexOf('.') + 1);
}

function detailGroup(checkpoint: HierarchicalCheckpoint): FlowDetail['group'] {
  const type = checkpoint.typeAsString?.toLowerCase();
  if (type === 'infopoint') return 'info';
  if (type === 'outputpoint') return 'output';
  if (/^(session|system)key /i.test(checkpoint.name)) return 'session';
  return 'input';
}

function buildStep(start: HierarchicalCheckpoint): FlowStep {
  const { kind, title } = kindAndTitle(start.name);
  const children = start.children ?? [];
  const last = children.at(-1);
  const lastType = last?.typeAsString?.toLowerCase();
  const end = last && (lastType === 'endpoint' || lastType === 'abortpoint') ? last : null;
  const details: FlowDetail[] = [];
  const steps: FlowStep[] = [];
  for (const child of children) {
    if (child === end) continue;
    if (child.typeAsString?.toLowerCase() === 'startpoint') {
      steps.push(buildStep(child));
    } else {
      details.push({ label: child.name, group: detailGroup(child), value: child.message, checkpoint: child });
      // Checkpoints onder een losse checkpoint (zeldzaam) ook meenemen.
      for (const grandChild of child.children ?? []) {
        if (grandChild.typeAsString?.toLowerCase() === 'startpoint') steps.push(buildStep(grandChild));
      }
    }
  }
  const childFailed = steps.some((s) => s.outcome === 'error');
  let outcome: StepOutcome = 'open';
  if (end) outcome = end.typeAsString.toLowerCase() === 'abortpoint' ? 'error' : 'ok';
  if (outcome === 'ok' && childFailed && kind === 'pipeline') outcome = 'ok';
  return {
    id: start.uid,
    kind,
    title,
    fullName: start.name,
    className: shortClass(start.sourceClassName),
    input: start.message,
    output: end?.message ?? null,
    outcome,
    details,
    steps,
    start,
    end,
  };
}

/** Zet de checkpointboom van een rapport om in stappen (pipeline → pipes → senders). */
export function buildFlow(report: HierarchicalReport): FlowStep[] {
  const result: FlowStep[] = [];
  for (const child of report.children ?? []) {
    if (child.typeAsString?.toLowerCase() === 'startpoint') {
      result.push(buildStep(child));
    }
  }
  return result;
}

/** Aantal stappen (recursief) en het aantal mislukte. */
export function countSteps(steps: FlowStep[]): { total: number; failed: number } {
  let total = 0;
  let failed = 0;
  for (const step of steps) {
    total++;
    if (step.outcome === 'error') failed++;
    const nested = countSteps(step.steps);
    total += nested.total;
    failed += nested.failed;
  }
  return { total, failed };
}
