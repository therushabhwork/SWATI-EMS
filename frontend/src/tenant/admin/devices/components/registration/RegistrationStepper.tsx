interface StepItem {
  number: string;
  title: string;
}

const STEPS: StepItem[] = [
  { number: '01', title: 'Gateway Configuration' },
  { number: '02', title: 'Meter Details' },
  { number: '03', title: 'Register Mapping' },
  { number: '04', title: 'Review & Publish' },
];

interface RegistrationStepperProps {
  currentStep: number;
  completedSteps: number[];
  onStepClick: (stepIndex: number) => void;
}

export function RegistrationStepper({
  currentStep,
  completedSteps,
  onStepClick,
}: RegistrationStepperProps) {
  return (
    <div className="py-4 border-b border-ems-border">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {STEPS.map((step, idx) => {
          const isActive = currentStep === idx;
          const isCompleted = completedSteps.includes(idx);
          const canClick = isCompleted || idx < currentStep;

          return (
            <button
              key={step.number}
              type="button"
              disabled={!canClick && !isActive}
              onClick={() => canClick && onStepClick(idx)}
              className={`text-left pb-2.5 border-b-2 transition-colors ${
                isActive
                  ? 'border-ems-primary text-ems-primary'
                  : isCompleted
                  ? 'border-ems-primary/40 text-ems-text hover:text-ems-primary cursor-pointer'
                  : 'border-ems-border text-ems-muted cursor-default'
              }`}
            >
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span
                  className={`px-1.5 py-0.5 rounded text-[11px] ${
                    isActive
                      ? 'bg-ems-primary text-white'
                      : isCompleted
                      ? 'bg-ems-primary-light text-ems-primary'
                      : 'bg-ems-bg text-ems-muted'
                  }`}
                >
                  {step.number}
                </span>
                <span className="truncate">{step.title}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
