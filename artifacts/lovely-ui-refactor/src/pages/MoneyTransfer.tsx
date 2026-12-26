import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, Bell, CheckCircle2, Loader2, ReceiptText, X } from 'lucide-react';
import TransferHeader from '@/components/TransferHeader';
import TransferStepper from '@/components/TransferStepper';

type TransferData = {
  feeType: 'fee' | 'matching' | 'added' | 'release' | 'transaction' | 'processing' | '';
  feeAmount: string;
  transferFeeAmount: string;
  registeredBeneficiaryName: string;
  registeredBankName: string;
  registeredAccountNumber: string;
  registeredCurrency: 'SAR' | 'USD' | 'EUR' | 'GBP' | 'AED';
  registeredPurpose: string;
  beneficiaryName: string;
  bankName: string;
  accountNumber: string;
  currency: 'SAR' | 'USD' | 'EUR' | 'GBP' | 'AED';
  amount: string;
  purpose: string;
};

type ProcessResult = {
  status: 'loading' | 'success' | 'error';
  message: string;
};

function formatWithCommas(value: string): string {
  const num = value.replace(/,/g, '');
  if (num === '' || isNaN(Number(num))) return value;
  const parts = num.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

export default function MoneyTransfer() {
  const initialStep = (() => {
    const requestedStep = Number(new URLSearchParams(window.location.search).get('step'));
    return [1, 2, 3, 4, 5].includes(requestedStep) ? requestedStep : 1;
  })();
  const [step, setStep] = useState(initialStep);
  const [formData, setFormData] = useState<TransferData>({
    feeType: 'fee',
    feeAmount: '',
    transferFeeAmount: '',
    registeredBeneficiaryName: '',
    registeredBankName: 'مصرف الراجحي',
    registeredAccountNumber: '',
    registeredCurrency: 'SAR',
    registeredPurpose: 'trading',
    beneficiaryName: '',
    bankName: 'مصرف الراجحي',
    accountNumber: '',
    currency: 'SAR',
    amount: '',
    purpose: 'trading',
  });
  const [feeAmountDisplay, setFeeAmountDisplay] = useState('');
  const [amountDisplay, setAmountDisplay] = useState('');
  const [transferFeeDisplay, setTransferFeeDisplay] = useState('');
  const [processResult, setProcessResult] = useState<ProcessResult | null>(
    initialStep === 5 ? { status: 'loading', message: 'جاري التنفيذ...' } : null
  );
  const [showBanner, setShowBanner] = useState(false);

  const handleInputChange = useCallback((field: keyof TransferData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  const handleFeeAmountChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/,/g, '');
    setFormData(prev => ({ ...prev, feeAmount: raw }));
    setFeeAmountDisplay(formatWithCommas(raw));
  }, []);

  const handleAmountChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/,/g, '');
    setFormData(prev => ({ ...prev, amount: raw }));
    setAmountDisplay(formatWithCommas(raw));
  }, []);

  const handleTransferFeeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/,/g, '');
    setFormData(prev => ({ ...prev, transferFeeAmount: raw }));
    setTransferFeeDisplay(formatWithCommas(raw));
  }, []);

  const validateStep = useCallback((s: number): boolean => {
    switch (s) {
      case 1:
        return formData.feeType !== ''
          && formData.feeAmount !== ''
          && formData.registeredBeneficiaryName !== ''
          && formData.registeredBankName !== ''
          && formData.registeredAccountNumber !== ''
          && formData.registeredPurpose !== '';
      case 2: return formData.beneficiaryName !== '' && formData.bankName !== '' && formData.accountNumber !== '';
      case 3: return formData.amount !== '' && formData.purpose !== '';
      default: return true;
    }
  }, [formData]);

  const handleNext = useCallback(() => {
    if (validateStep(step)) {
      if (step < 4) setStep(step + 1);
      else handleExecuteTransfer();
    }
  }, [step, validateStep]);

  const handleBack = useCallback(() => {
    if (step > 1) setStep(step - 1);
  }, [step]);

  // طلب إذن الإشعارات عند الوصول لخطوة التأكيد
  useEffect(() => {
    if (step === 4 && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [step]);

  const sendTransferNotification = useCallback((message: string) => {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    try {
      new Notification('مصرف الراجحي – نتيجة التحويل', {
        body: message,
        icon: '/icon-192.svg',
        dir: 'rtl',
        lang: 'ar',
        tag: 'rajhi-transfer-result',
        renotify: true,
      });
    } catch {
      // بيئات لا تدعم الإشعارات تُتجاهل بصمت
    }
  }, []);

  const handleExecuteTransfer = useCallback(() => {
    setStep(5);
    setProcessResult({ status: 'loading', message: 'جاري التنفيذ...' });

    setTimeout(() => {
      const formattedFee = formatWithCommas(formData.feeAmount);
      let errorMessage = '';
      if (formData.feeType === 'matching') {
        errorMessage = `فشل التحويل.  لتأكيد الدفع يرجى دفع مبلغ المطابقة ${formattedFee} ﷼`;
      } else if (formData.feeType === 'fee') {
        errorMessage = `تمت مطابقة بيانات المستفيد لإتمام عملية السحب يرجى سداد رسوم تأكيد السحب ${formattedFee} ﷼`;
      } else if (formData.feeType === 'added') {
        errorMessage = `فشل التحويل يجب على المستفيد دفع القيمة المضافة ${formattedFee} ﷼`;
      } else if (formData.feeType === 'release') {
        errorMessage = `فشل التحويل يجب على المستفيد دفع مبلغ تحرير الارباح ${formattedFee} ﷼`;
      } else if (formData.feeType === 'transaction') {
        errorMessage = `تعذر سحب الأرباح المتبقي عليكم دفع مبلغ المعاملة "${formattedFee}" ريال لنتمكن من تأكيد تحويل أرباحك بنجاح 🛑ملاحظة هامة 🚸♨️ الغرض من المعاملة معاملات تسجيل الخروج من الشركة ضمن المتطلبات المتفق عليها🤝👍`;
      } else if (formData.feeType === 'processing') {
        errorMessage = `فشل التحويل يجب على المستفيد دفع مبلغ رسوم المعالجة لتأكيد تحويل الأرباح ${formattedFee} ﷼`;
      }
      setProcessResult({ status: 'error', message: errorMessage });
      setShowBanner(true);
      sendTransferNotification(errorMessage);
    }, 2000);
  }, [formData.feeType, formData.feeAmount, sendTransferNotification]);

  const handleRetry = useCallback(() => {
    setStep(1);
    setProcessResult(null);
    setShowBanner(false);
    setFeeAmountDisplay('');
    setAmountDisplay('');
    setTransferFeeDisplay('');
    setFormData({
      feeType: 'fee',
      feeAmount: '',
      transferFeeAmount: '',
      registeredBeneficiaryName: '',
      registeredBankName: 'مصرف الراجحي',
      registeredAccountNumber: '',
      registeredCurrency: 'SAR',
      registeredPurpose: 'trading',
      beneficiaryName: '',
      bankName: 'مصرف الراجحي',
      accountNumber: '',
      currency: 'SAR',
      amount: '',
      purpose: 'trading',
    });
  }, []);

  const maskAccount = (acc: string) => {
    if (acc.length <= 4) return acc;
    return acc.slice(-4) + ' **** **** ****';
  };

  const purposeLabel = (p: string) => {
    if (p === 'trading') return 'أرباح التداول';
    if (p === 'investment') return 'استثمار';
    if (p === 'other') return 'أخرى';
    return p;
  };

  const currencyLabels: Record<string, string> = {
    SAR: 'ر.س', USD: 'USD', EUR: 'EUR', GBP: 'GBP', AED: 'AED',
  };

  const inputClasses = "text-right h-[50px] rounded-xl bg-white border-0 text-[15px] font-cairo px-4 shadow-sm text-[#252a33] focus-visible:ring-0";
  const btnPrimary = "w-full h-[52px] rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-[16px] shadow-[0_8px_18px_rgba(0,82,165,0.18)]";

  // Step 1: Fees and transfer details
  const renderStep1 = (
    <div className="space-y-4">
      <h2 className="text-[17px] font-bold text-foreground text-center mb-2">بيانات الرسوم</h2>
      <div>
        <label className="block text-[13px] font-medium text-muted-foreground mb-1 text-right">مبلغ المطلوب دفعة</label>
        <Input
          type="text"
          inputMode="numeric"
          placeholder="أدخل المبلغ"
          value={feeAmountDisplay}
          onChange={handleFeeAmountChange}
          className={inputClasses}
          dir="rtl"
        />
      </div>
      <div>
        <label className="block text-[13px] font-medium text-muted-foreground mb-1 text-right">المطالبة/ب</label>
        <Select value={formData.feeType} onValueChange={(v) => handleInputChange('feeType', v)}>
          <SelectTrigger className="text-right h-[42px] rounded-xl bg-secondary border-0 text-[14px]" dir="rtl">
            <SelectValue placeholder="اختر نوع المطالبة" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="fee">مبلغ الرسوم</SelectItem>
            <SelectItem value="matching">مبلغ المطابقة</SelectItem>
            <SelectItem value="added">القيمة المضافة</SelectItem>
            <SelectItem value="release">مبلغ التحرير</SelectItem>
            <SelectItem value="transaction">مبلغ المعاملة</SelectItem>
            <SelectItem value="processing">رسوم المعالجة</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border-t border-[#e4e8ee] pt-4">
        <h2 className="text-[17px] font-bold text-foreground text-center mb-3">بيانات التحويل المسجلة</h2>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="block text-[13px] font-semibold text-[#303846] text-right">اسم المستفيد</label>
            <Input
              type="text"
              placeholder="أدخل اسم المستفيد"
              value={formData.registeredBeneficiaryName}
              onChange={(e) => handleInputChange('registeredBeneficiaryName', e.target.value)}
              className={inputClasses}
              dir="rtl"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[13px] font-semibold text-[#303846] text-right">اسم البنك</label>
            <Input
              type="text"
              placeholder="أدخل اسم البنك"
              value={formData.registeredBankName}
              onChange={(e) => handleInputChange('registeredBankName', e.target.value)}
              className={inputClasses}
              dir="rtl"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[13px] font-semibold text-[#303846] text-right">رقم الحساب / الآيبان</label>
            <Input
              type="text"
              placeholder="أدخل رقم الحساب"
              value={formData.registeredAccountNumber}
              onChange={(e) => handleInputChange('registeredAccountNumber', e.target.value)}
              className={`${inputClasses} tracking-wide`}
              dir="ltr"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-[13px] font-semibold text-[#303846] text-right">عملة التحويل المسجلة</label>
            <Select value={formData.registeredCurrency} onValueChange={(v) => handleInputChange('registeredCurrency', v)}>
              <SelectTrigger className="text-right h-[48px] rounded-xl bg-white border border-[#1a6b8a] text-[15px] px-4 shadow-sm focus:ring-0" dir="rtl">
                <SelectValue placeholder="اختر العملة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SAR">ر.س</SelectItem>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
                <SelectItem value="GBP">GBP</SelectItem>
                <SelectItem value="AED">AED</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[13px] font-semibold text-[#303846] text-right">مبلغ التحويل</label>
            <div className="grid grid-cols-[60px_1fr] items-center h-[50px] rounded-xl bg-white px-4 shadow-sm" dir="ltr">
              <span className="text-[#8b93a1] text-[15px]">{currencyLabels[formData.registeredCurrency]}</span>
              <Input
                type="text"
                inputMode="numeric"
                placeholder="0.00"
                value={feeAmountDisplay}
                onChange={handleFeeAmountChange}
                className="h-full bg-transparent border-0 text-right text-[18px] text-[#252a33] focus-visible:ring-0 p-0"
                dir="ltr"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[13px] font-semibold text-[#303846] text-right">الغرض من التحويل</label>
            <Select value={formData.registeredPurpose} onValueChange={(v) => handleInputChange('registeredPurpose', v)}>
              <SelectTrigger className="text-right h-[48px] rounded-xl bg-white border border-[#1a6b8a] text-[15px] px-4 shadow-sm focus:ring-0" dir="rtl">
                <SelectValue placeholder="اختر الغرض" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="trading">أرباح التداول</SelectItem>
                <SelectItem value="investment">استثمار</SelectItem>
                <SelectItem value="other">أخرى</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </div>
  );

  // Step 2: Beneficiary
  const renderStep2 = (
    <div className="space-y-4 pt-1">
      <h2 className="text-[18px] font-bold text-[#1e2530] text-right mb-4">بيانات المستفيد الجديد</h2>
      <div className="space-y-1.5">
        <label className="block text-[13px] font-semibold text-[#303846] text-right">اسم المستفيد</label>
        <Input type="text" placeholder="أدخل اسم المستفيد" value={formData.beneficiaryName}
          onChange={(e) => handleInputChange('beneficiaryName', e.target.value)}
          className={inputClasses} dir="rtl" />
      </div>
      <div className="space-y-1.5">
        <label className="block text-[13px] font-semibold text-[#303846] text-right">اسم البنك</label>
        <Input type="text" placeholder="أدخل اسم البنك" value={formData.bankName}
          onChange={(e) => handleInputChange('bankName', e.target.value)}
          className={inputClasses} dir="rtl" />
      </div>
      <div className="space-y-1.5">
        <label className="block text-[13px] font-semibold text-[#303846] text-right">رقم الحساب / الآيبان</label>
        <Input type="text" placeholder="أدخل رقم الحساب" value={formData.accountNumber}
          onChange={(e) => handleInputChange('accountNumber', e.target.value)}
          className={`${inputClasses} tracking-wide`} dir="ltr" />
      </div>
    </div>
  );

  // Step 3: Amount
  const renderStep3 = (
    <div className="space-y-4">
      <div className="text-center space-y-1">
        <h2 className="text-[19px] font-bold text-[#1e2530]">أدخل المبلغ</h2>
        <p className="text-[14px] text-[#697281]">
          أنت بصدد التحويل إلى <span className="font-semibold text-[#1e2530]">{formData.beneficiaryName || 'المستفيد'}</span>
        </p>
      </div>

      <div className="space-y-3">
        <p className="text-center text-[13px] font-semibold text-[#303846]">اختر العملة</p>
        <div className="px-[4%]">
          <div className="grid grid-cols-4 gap-2" dir="rtl">
            {(['SAR', 'USD', 'EUR', 'GBP'] as const).map((curr) => (
              <button
                key={curr}
                onClick={() => handleInputChange('currency', curr)}
                className={`h-[38px] rounded-full font-bold text-[13px] transition-all ${
                  formData.currency === curr
                    ? 'bg-primary text-white shadow-[0_6px_14px_rgba(0,82,165,0.2)]'
                    : 'bg-white text-[#697281] shadow-sm'
                }`}
              >
                {currencyLabels[curr]}
              </button>
            ))}
          </div>
          <div className="flex justify-center mt-2">
            <button
              onClick={() => handleInputChange('currency', 'AED')}
              className={`h-[36px] min-w-[76px] rounded-full font-bold text-[13px] transition-all ${
                formData.currency === 'AED'
                  ? 'bg-primary text-white shadow-[0_6px_14px_rgba(0,82,165,0.2)]'
                  : 'bg-white text-[#697281] shadow-sm'
              }`}
            >
              AED
            </button>
          </div>
        </div>
      </div>

      <div className="pb-5 border-b border-[#dfe3ea] pt-5">
        <div className="relative flex items-end justify-center" dir="ltr">
          <span className="absolute left-0 bottom-2 text-[#7c8491] text-[15px]">{currencyLabels[formData.currency]}</span>
          <Input
            type="text"
            inputMode="numeric"
            placeholder="0.00"
            value={amountDisplay}
            onChange={handleAmountChange}
            className="h-[70px] w-full max-w-[300px] bg-transparent border-0 shadow-none outline-none text-center text-[44px] font-bold tracking-wide text-[#111827] placeholder:text-[#9aa1ac] focus-visible:ring-0 focus-visible:ring-offset-0 p-0"
            dir="ltr"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="block text-[14px] font-semibold text-[#303846] text-right">الغرض من التحويل</label>
        <Select value={formData.purpose} onValueChange={(v) => handleInputChange('purpose', v)}>
          <SelectTrigger className="text-right h-[48px] rounded-xl bg-white border border-[#1a6b8a] text-[15px] px-4 shadow-sm focus:ring-0" dir="rtl">
            <SelectValue placeholder="اختر الغرض" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="trading">أرباح التداول</SelectItem>
            <SelectItem value="investment">استثمار</SelectItem>
            <SelectItem value="other">أخرى</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <label className="block text-[14px] font-semibold text-[#303846] text-right">الرسوم</label>
        <div className="grid grid-cols-[60px_1fr] items-center h-[50px] rounded-xl bg-white px-4 shadow-sm" dir="ltr">
          <span className="text-[#8b93a1] text-[15px]">ر.س</span>
          <Input
            type="text"
            inputMode="numeric"
            placeholder="0.00"
            value={transferFeeDisplay}
            onChange={handleTransferFeeChange}
            className="h-full bg-transparent border-0 text-right text-[18px] text-[#252a33] focus-visible:ring-0 p-0"
            dir="ltr"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 rounded-xl bg-[#fffbea] border border-[#fff4c7] px-4 py-3 text-[#8b6b35]">
        <AlertCircle className="w-5 h-5 flex-shrink-0 text-[#b98623]" />
        <p className="text-[12px] leading-6 text-center flex-1">
          يرجى التأكد من صحة بيانات المستفيد والمبلغ المدخل. التحويلات داخل المصرف تتم فوراً ولا يمكن إلغاؤها.
        </p>
      </div>
    </div>
  );

  // Step 4: Confirmation
  const renderStep4 = (
    <div className="pt-1">
      <h2 className="text-[19px] font-bold text-[#1e2530] text-center mb-6">تأكيد البيانات</h2>
      <div className="bg-white rounded-2xl overflow-hidden shadow-sm border border-[#e5e9ef]">
        <div className="text-center py-5 border-b border-[#edf0f4]">
          <p className="text-[13px] text-[#8b93a1] mb-1">مبلغ التحويل</p>
          <p className="text-[26px] font-extrabold text-primary tracking-wide">
            {formData.currency} {Number(formData.amount || 0).toLocaleString()}
          </p>
        </div>

        <div className="px-5 py-4 space-y-3">
          <div className="grid grid-cols-[1fr_90px] items-center gap-3" dir="ltr">
            <span className="font-semibold text-[15px] text-[#1f2933] text-right" dir="rtl">{formData.beneficiaryName}</span>
            <span className="text-[13px] text-[#8b93a1] text-right">اسم المستفيد</span>
          </div>
          <div className="grid grid-cols-[1fr_90px] items-center gap-3" dir="ltr">
            <span className="font-medium text-[15px] text-[#1f2933] text-left" dir="ltr">{maskAccount(formData.accountNumber)}</span>
            <span className="text-[13px] text-[#8b93a1] text-right">رقم الحساب</span>
          </div>
          <div className="grid grid-cols-[1fr_90px] items-center gap-3" dir="ltr">
            <span className="font-semibold text-[15px] text-[#1f2933] text-right" dir="rtl">{formData.bankName}</span>
            <span className="text-[13px] text-[#8b93a1] text-right">البنك</span>
          </div>
          <div className="grid grid-cols-[1fr_90px] items-center gap-3" dir="ltr">
            <span className="font-semibold text-[15px] text-[#1f2933] text-right" dir="rtl">{purposeLabel(formData.purpose)}</span>
            <span className="text-[13px] text-[#8b93a1] text-right">الغرض</span>
          </div>
          <div className="grid grid-cols-[1fr_90px] items-center gap-3 pt-2" dir="ltr">
            <span className="font-bold text-[15px] text-[#17835b] text-right" dir="rtl">
              {formData.transferFeeAmount
                ? `${formatWithCommas(formData.transferFeeAmount)} ر.س`
                : '0.00 ر.س'}
            </span>
            <span className="text-[13px] text-[#8b93a1] text-right">الرسوم</span>
          </div>
        </div>
      </div>
    </div>
  );

  // Step 5: Processing / Result
  const renderStep5 = () => {
    if (!processResult) return null;
    return (
      <div className="flex w-full flex-col items-center justify-center px-3">
        {processResult.status === 'loading' && (
          <>
            <Loader2 className="w-11 h-11 text-primary animate-spin mb-4" />
            <p className="text-[15px] text-foreground">{processResult.message}</p>
          </>
        )}
        {processResult.status === 'error' && (
          <>
            <div className="w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
              <X className="w-7 h-7 text-destructive" strokeWidth={3} />
            </div>
            <p className="text-[17px] font-bold text-foreground text-center mb-3">فشل السحب</p>
            <div className="w-full bg-destructive/5 p-4 rounded-xl mb-5 text-center">
              <p className="text-destructive text-[14px] font-bold leading-relaxed">{processResult.message}</p>
            </div>
            <div className="w-full overflow-hidden rounded-2xl border border-[#e5e9ef] bg-white text-right shadow-sm mb-5" dir="rtl">
              <div className="h-1.5 bg-primary" />
              <div className="flex items-center justify-between border-b border-[#edf0f4] px-5 py-4">
                <div>
                  <p className="text-[15px] font-bold text-[#1f2933]">{formData.registeredBankName || 'بيانات التحويل'}</p>
                  <p className="mt-0.5 text-[12px] text-[#8b93a1]">إيصال التحويل</p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <ReceiptText className="h-5 w-5" />
                </div>
              </div>

              <div className="space-y-3 px-5 py-4">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[13px] text-[#8b93a1]">المبلغ</span>
                  <span className="text-[20px] font-extrabold tracking-wide text-primary" dir="ltr">
                    {formData.feeAmount
                      ? `${formatWithCommas(formData.feeAmount)} ${currencyLabels[formData.registeredCurrency]}`
                      : '--'}
                  </span>
                </div>
                <div className="h-px bg-[#edf0f4]" />
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[13px] text-[#8b93a1]">اسم المستفيد</span>
                  <span className="text-[14px] font-semibold text-[#1f2933]">{formData.registeredBeneficiaryName || '--'}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[13px] text-[#8b93a1]">حساب المستفيد</span>
                  <span className="max-w-[68%] break-all text-left font-mono text-[14px] font-semibold tracking-wide text-[#1f2933]" dir="ltr">
                    {formData.registeredAccountNumber || '--'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[13px] text-[#8b93a1]">البنك</span>
                  <span className="text-[14px] font-semibold text-[#1f2933]">{formData.registeredBankName || '--'}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[13px] text-[#8b93a1]">الغرض</span>
                  <span className="text-[14px] font-semibold text-[#1f2933]">{purposeLabel(formData.registeredPurpose)}</span>
                </div>
                <div className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-[#fffbea] px-3 py-2.5 text-[12px] text-[#8b6b35]">
                  <CheckCircle2 className="h-4 w-4 flex-shrink-0 text-[#b98623]" />
                  <span>بيانات التحويل المسجلة</span>
                </div>
              </div>
            </div>
            <Button onClick={handleRetry} className="w-full h-[52px] rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold !text-[11px] shadow-[0_8px_18px_rgba(0,82,165,0.18)]">
              العودة والمحاولة مرة أخرى
            </Button>
          </>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background font-cairo">
      <TransferHeader />

      {/* ── إشعار نتيجة التحويل ── */}
      {showBanner && processResult?.status === 'error' && (
        <div
          className="fixed top-0 left-0 right-0 z-50 animate-slideDown px-3 pt-2 pb-1"
          dir="rtl"
          style={{ fontFamily: 'Cairo, sans-serif' }}
        >
          <div className="bg-white rounded-2xl shadow-[0_4px_24px_rgba(0,0,0,0.18)] px-3 py-3 flex items-start gap-2">
            {/* أيقونة التحذير — أقصى اليمين مباشرةً قبل النص */}
            <div className="flex-shrink-0 mt-0.5 w-[30px] h-[30px] rounded-[8px] bg-[#fde8e8] flex items-center justify-center">
              <div className="w-[13px] h-[13px] rounded-full border border-[#e03030] flex items-center justify-center">
                <span className="text-[#e03030] font-black text-[7px] leading-none">!</span>
              </div>
            </div>

            {/* النص */}
            <div className="flex-1 min-w-0">
               <p className="text-[13px] font-bold text-[#1a1a2e] leading-snug mb-0.5">فشل السحب</p>
              <p className="text-[11.5px] text-[#444] leading-relaxed">{processResult.message}</p>
            </div>

            {/* زر الإغلاق — أقصى اليسار */}
            <button
              onClick={() => setShowBanner(false)}
              className="flex-shrink-0 mt-0.5 w-6 h-6 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-3.5 h-3.5 text-gray-400" />
            </button>
          </div>
        </div>
      )}

      <main className={step <= 4 ? 'max-w-[420px] mx-auto px-4 py-3' : 'max-w-[420px] mx-auto px-4 min-h-[calc(100vh-49px)] flex items-center justify-center'}>
        {step <= 4 ? (
          <div>
            <TransferStepper currentStep={step} />
            <div className="mb-3">
              {step === 1 && renderStep1}
              {step === 2 && renderStep2}
              {step === 3 && renderStep3}
              {step === 4 && renderStep4}
            </div>

            {step >= 1 && step <= 2 && (
              <div className="space-y-5 mt-6">
                <Button onClick={handleNext} disabled={!validateStep(step)} className={btnPrimary}>
                  حفظ واستمرار
                </Button>
                {step > 1 && (
                  <button onClick={handleBack}
                    className="w-full text-center text-[#7a8390] font-medium text-[14px] py-1 hover:text-foreground transition-colors">
                    رجوع
                  </button>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="flex items-center gap-4 mt-6" dir="ltr">
                <Button onClick={handleNext} disabled={!validateStep(step)}
                  className="w-[62%] h-[52px] rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-[16px] shadow-[0_8px_18px_rgba(0,82,165,0.18)]">
                  استمرار
                </Button>
                <button onClick={handleBack}
                  className="flex-1 h-[52px] text-center text-[#6f7784] font-bold text-[16px] hover:text-foreground transition-colors">
                  رجوع
                </button>
              </div>
            )}

            {step === 4 && (
              <div className="flex items-center gap-4 mt-6" dir="ltr">
                <Button onClick={handleExecuteTransfer}
                  className="w-[62%] h-[52px] rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-[15px] shadow-[0_8px_18px_rgba(0,82,165,0.18)]">
                  تنفيذ العملية
                </Button>
                <button onClick={handleBack}
                  className="flex-1 h-[52px] text-center text-[#6f7784] font-bold text-[16px] hover:text-foreground transition-colors">
                  تعديل
                </button>
              </div>
            )}
          </div>
        ) : (
          <>
            {step === 5 && renderStep5()}
          </>
        )}
      </main>
    </div>
  );
}
