// إعدادات قواعد الغرامات وكلمة سر الأدمن
export const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'admin123';

export const FINE_RATES = {
  delayPerMinute: 30, // ليرة سوري لكل دقيقة
  examLow: 135, // أقل من 75%
  examAbsent: 540, // غياب عن المذاكرة
};
