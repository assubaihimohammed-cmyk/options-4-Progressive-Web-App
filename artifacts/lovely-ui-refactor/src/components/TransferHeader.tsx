import { Bell, Menu } from 'lucide-react';

export default function TransferHeader() {
  return (
    <header className="bg-white border-b border-border sticky top-0 z-50">
      <div className="max-w-[420px] mx-auto px-[20px] py-2 flex items-center justify-between" dir="ltr">
        <Bell className="w-5 h-5 text-foreground cursor-pointer" />
        <div className="flex items-center gap-2" dir="ltr">
          <div className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-primary">
            <span className="text-[13px] font-bold text-primary-foreground">R</span>
          </div>
          <span className="font-bold text-foreground text-[16px]">الراجحي</span>
        </div>
        <Menu className="w-5 h-5 text-foreground cursor-pointer" />
      </div>
    </header>
  );
}
