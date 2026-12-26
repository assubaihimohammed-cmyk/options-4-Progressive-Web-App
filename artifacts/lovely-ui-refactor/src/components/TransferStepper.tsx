import { Check } from 'lucide-react';

interface StepperProps {
  currentStep: number;
}

export default function TransferStepper({ currentStep }: StepperProps) {
  const steps = [4, 3, 2, 1];

  return (
    <div className="flex flex-row items-center justify-start mb-5 px-2 pt-1 text-left" dir="ltr">
      {steps.map((s) => (
        <div key={s} className="flex items-center flex-1 last:flex-initial">
          <div
            className={`w-[40px] h-[40px] rounded-full flex items-center justify-center font-bold text-[13px] transition-all flex-shrink-0 ${
              s < currentStep
                ? 'bg-primary text-primary-foreground shadow-[0_6px_14px_rgba(0,82,165,0.2)]'
                : s === currentStep
                ? 'bg-primary text-primary-foreground shadow-[0_6px_14px_rgba(0,82,165,0.2)]'
                : 'bg-[#e9edf3] text-[#8c95a3]'
            }`}
          >
            {s < currentStep ? <Check className="w-4 h-4" /> : s}
          </div>
          {s !== 1 && (
            <div
              className={`flex-1 h-[2.5px] mx-2 rounded transition-all ${
                s <= currentStep ? 'bg-primary' : 'bg-[#dfe4ec]'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );
}
