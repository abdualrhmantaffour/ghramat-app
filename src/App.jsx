import React, { useEffect, useMemo, useState } from 'react';
import {
  Menu,
  X,
  LayoutDashboard,
  Users,
  ScrollText,
  Info,import React, { useEffect, useMemo, useState } from 'react';
  import {
    Menu,
    X,
    LayoutDashboard,
    Users,
    ScrollText,
    Info,
    ShieldCheck,
    Wallet,
    Utensils,
    Trophy,
    Flame,
    Lock,
    LogOut,
    PlusCircle,
    Trash2,
    CheckCircle2,
    Clock,
    Sparkles,
    Search,
    UserPlus,
    Printer,
  } from 'lucide-react';
  import {
    collection,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    onSnapshot,
    query,
    orderBy,
    serverTimestamp,
  } from 'firebase/firestore';
  import { db, isFirebaseConfigured } from './firebase';
  import { ADMIN_PASSWORD, FINE_RATES } from './config';
  
  const DEMO_STUDENTS = [
    { id: 's1', name: 'عمر' },
    { id: 's2', name: 'سعيد' },
    { id: 's3', name: 'خالد' },
    { id: 's4', name: 'محمود' },
  ];
  
  const DEMO_FINES = [
    { id: '1', student: 'عمر', type: 'delay', label: 'تأخير (5 د)', amount: 150, quarters: 0, paid: true, cycleArchived: false, createdAt: Date.now() - 400000 },
    { id: '2', student: 'سعيد', type: 'exam', label: 'مذاكرة (<75%)', amount: 135, quarters: 0, paid: false, cycleArchived: false, createdAt: Date.now() - 300000 },
    { id: '3', student: 'خالد', type: 'zinakha', label: 'زناخة (1/4)', amount: 0, quarters: 0.25, paid: true, cycleArchived: false, createdAt: Date.now() - 200000 },
    { id: '4', student: 'محمود', type: 'absent', label: 'غياب مذاكرة', amount: 540, quarters: 0, paid: true, cycleArchived: false, createdAt: Date.now() - 100000 },
  ];
  
  const STORAGE_FINES_KEY = 'ghramat_fines_v1';
  const STORAGE_AZAYEM_KEY = 'ghramat_azayem_v1';
  const STORAGE_STUDENTS_KEY = 'ghramat_students_v1';
  
  const NAV_ITEMS = [
    { id: 'home', label: 'الرئيسية', icon: LayoutDashboard },
    { id: 'students', label: 'قائمة الطلاب', icon: Users },
    { id: 'rules', label: 'لائحة العقوبات', icon: ScrollText },
    { id: 'about', label: 'عن الموقع', icon: Info },
  ];
  
  export default function App() {
    const [page, setPage] = useState(() => (window.location.hash === '#admin' ? 'admin' : 'home'));
    const [menuOpen, setMenuOpen] = useState(false);
  
    // بيانات الطلاب والغرامات والعزائم
    const [students, setStudents] = useState([]);
    const [fines, setFines] = useState([]);
    const [azayem, setAzayem] = useState([]);
    const [loading, setLoading] = useState(true);
  
    // حالة الأدمن
    const [isAdmin, setIsAdmin] = useState(() => sessionStorage.getItem('ghramat_admin') === '1');
    const [password, setPassword] = useState('');
    const [loginError, setLoginError] = useState('');
  
    // نموذج إضافة طالب (في لوحة الأدمن)
    const [newStudentName, setNewStudentName] = useState('');
    const [addingStudent, setAddingStudent] = useState(false);
  
    // نموذج إضافة غرامة
    const [studentName, setStudentName] = useState('');
    const [fineType, setFineType] = useState('delay');
    const [delayMinutes, setDelayMinutes] = useState(5);
    const [zinakhaQuarters, setZinakhaQuarters] = useState(0.25);
    const [submitting, setSubmitting] = useState(false);
  
    // بحث قائمة الطلاب
    const [studentQuery, setStudentQuery] = useState('');
  
    // إشعار سريع (Toast)
    const [toast, setToast] = useState('');
  
    const showToast = (msg) => {
      setToast(msg);
      setTimeout(() => setToast(''), 2800);
    };
  
    useEffect(() => {
      const onHashChange = () => {
        if (window.location.hash === '#admin') setPage('admin');
      };
      window.addEventListener('hashchange', onHashChange);
      return () => window.removeEventListener('hashchange', onHashChange);
    }, []);
  
    // جلب البيانات من Firestore أو localStorage
    useEffect(() => {
      if (isFirebaseConfigured && db) {
        const qStudents = query(collection(db, 'students'), orderBy('name', 'asc'));
        const unsubStudents = onSnapshot(qStudents, (snap) => {
          setStudents(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        });
  
        const qFines = query(collection(db, 'fines'), orderBy('createdAt', 'desc'));
        const unsubFines = onSnapshot(
          qFines,
          (snap) => {
            setFines(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
            setLoading(false);
          },
          (err) => {
            console.error('Firestore fines error:', err);
            setLoading(false);
          }
        );
  
        const qAzayem = query(collection(db, 'azayem'), orderBy('completedAt', 'desc'));
        const unsubAzayem = onSnapshot(qAzayem, (snap) => {
          setAzayem(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        });
  
        return () => {
          unsubStudents();
          unsubFines();
          unsubAzayem();
        };
      } else {
        const savedStudents = localStorage.getItem(STORAGE_STUDENTS_KEY);
        const savedFines = localStorage.getItem(STORAGE_FINES_KEY);
        const savedAzayem = localStorage.getItem(STORAGE_AZAYEM_KEY);
        setStudents(savedStudents ? JSON.parse(savedStudents) : DEMO_STUDENTS);
        setFines(savedFines ? JSON.parse(savedFines) : DEMO_FINES);
        setAzayem(savedAzayem ? JSON.parse(savedAzayem) : []);
        setLoading(false);
      }
    }, []);
  
    // حفظ محلي عند الوضع التجريبي
    useEffect(() => {
      if (!isFirebaseConfigured && !loading) {
        localStorage.setItem(STORAGE_STUDENTS_KEY, JSON.stringify(students));
        localStorage.setItem(STORAGE_FINES_KEY, JSON.stringify(fines));
        localStorage.setItem(STORAGE_AZAYEM_KEY, JSON.stringify(azayem));
      }
    }, [students, fines, azayem, loading]);
  
    // حساب الإحصائيات ودمج أسماء الطلاب المدارة من الأدمن مع الغرامات
    const stats = useMemo(() => {
      let totalPaidMoney = 0;
      let totalUnpaidMoney = 0;
      let activeZinakhaQuarters = 0;
      const activeZinakhaContributors = {};
      const studentsMap = {};
  
      // أولاً: إضافة كل الطلاب المسجلين رسمياً في قاعدة البيانات
      students.forEach((st) => {
        if (st?.name && !studentsMap[st.name]) {
          studentsMap[st.name] = { name: st.name, paid: 0, owed: 0, zinakha: 0, count: 0 };
        }
      });
  
      // ثانياً: حساب الغرامات لكل طالب
      fines.forEach((f) => {
        if (!studentsMap[f.student]) {
          studentsMap[f.student] = { name: f.student, paid: 0, owed: 0, zinakha: 0, count: 0 };
        }
        studentsMap[f.student].count += 1;
  
        if (f.amount > 0) {
          if (f.paid) {
            totalPaidMoney += f.amount;
            studentsMap[f.student].paid += f.amount;
          } else {
            totalUnpaidMoney += f.amount;
            studentsMap[f.student].owed += f.amount;
          }
        }
  
        if (f.quarters > 0) {
          studentsMap[f.student].zinakha += f.quarters;
          if (!f.cycleArchived) {
            activeZinakhaQuarters += f.quarters;
            activeZinakhaContributors[f.student] = (activeZinakhaContributors[f.student] || 0) + f.quarters;
          }
        }
      });
  
      const studentsList = Object.values(studentsMap).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  
      let topContributor = { name: '—', amount: 0 };
      let topZinakha = { name: '—', quarters: 0 };
  
      studentsList.forEach((s) => {
        if (s.paid > topContributor.amount) topContributor = { name: s.name, amount: s.paid };
        if (s.zinakha > topZinakha.quarters) topZinakha = { name: s.name, quarters: s.zinakha };
      });
  
      const filledQuarters = Math.min(4, Math.round(activeZinakhaQuarters * 4));
      const isAzimaReady = activeZinakhaQuarters >= 1;
  
      return {
        totalPaidMoney,
        totalUnpaidMoney,
        activeZinakhaQuarters,
        filledQuarters,
        isAzimaReady,
        activeZinakhaContributors: Object.entries(activeZinakhaContributors),
        studentsList,
        topContributor,
        topZinakha,
      };
    }, [students, fines]);
  
    const navigate = (target) => {
      setPage(target);
      setMenuOpen(false);
      window.history.replaceState(null, '', target === 'admin' ? '#admin' : '#');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  
    const handleLogin = (e) => {
      e.preventDefault();
      if (password === ADMIN_PASSWORD) {
        setIsAdmin(true);
        sessionStorage.setItem('ghramat_admin', '1');
        setPassword('');
        setLoginError('');
        showToast('تم تسجيل دخول الأدمن بنجاح');
      } else {
        setLoginError('كلمة السر غير صحيحة');
      }
    };
  
    const handleLogout = () => {
      setIsAdmin(false);
      sessionStorage.removeItem('ghramat_admin');
      showToast('تم تسجيل الخروج');
    };
  
    // إضافة طالب جديد لقائمة الصف
    const handleAddStudent = async (e) => {
      e.preventDefault();
      if (!isAdmin) return;
      const clean = newStudentName.trim();
      if (!clean) return;
  
      if (students.some((s) => s.name === clean)) {
        showToast('هذا الاسم موجود مسبقاً');
        return;
      }
  
      setAddingStudent(true);
      try {
        if (isFirebaseConfigured && db) {
          await addDoc(collection(db, 'students'), {
            name: clean,
            createdAt: serverTimestamp(),
          });
        } else {
          setStudents((prev) => [...prev, { id: String(Date.now()), name: clean }]);
        }
        setNewStudentName('');
        showToast(`تمت إضافة "${clean}"`);
      } catch (err) {
        console.error(err);
        showToast('تعذر إضافة الطالب');
      } finally {
        setAddingStudent(false);
      }
    };
  
    // حذف طالب من القائمة المنسدلة
    const handleDeleteStudent = async (st) => {
      if (!isAdmin) return;
      if (!window.confirm(`حذف "${st.name}" من قائمة طلاب الصف؟ (لن تُحذف غراماته السابقة)`)) return;
  
      try {
        if (isFirebaseConfigured && db) {
          await deleteDoc(doc(db, 'students', st.id));
        } else {
          setStudents((prev) => prev.filter((s) => s.id !== st.id));
        }
        if (studentName === st.name) setStudentName('');
        showToast(`تم حذف "${st.name}" من القائمة`);
      } catch (err) {
        console.error(err);
        showToast('تعذر حذف الطالب');
      }
    };
  
    const handleAddFine = async (e) => {
      e.preventDefault();
      if (!isAdmin || !studentName) return;
      setSubmitting(true);
  
      let label = '';
      let amount = 0;
      let quarters = 0;
  
      if (fineType === 'delay') {
        const mins = Math.max(1, parseInt(delayMinutes, 10) || 1);
        label = `تأخير (${mins} د)`;
        amount = mins * FINE_RATES.delayPerMinute;
      } else if (fineType === 'exam') {
        label = 'مذاكرة (<75%)';
        amount = FINE_RATES.examLow;
      } else if (fineType === 'absent') {
        label = 'غياب مذاكرة';
        amount = FINE_RATES.examAbsent;
      } else {
        quarters = parseFloat(zinakhaQuarters);
        label = `زناخة (${Math.round(quarters * 4)}/4)`;
      }
  
      const newFine = {
        student: studentName,
        type: fineType,
        label,
        amount,
        quarters,
        paid: fineType === 'zinakha',
        cycleArchived: false,
        createdAt: isFirebaseConfigured ? serverTimestamp() : Date.now(),
      };
  
      try {
        if (isFirebaseConfigured && db) {
          await addDoc(collection(db, 'fines'), newFine);
        } else {
          setFines((prev) => [{ id: String(Date.now()), ...newFine }, ...prev]);
        }
        setStudentName('');
        showToast('تم تسجيل الغرامة بنجاح');
        navigate('home');
      } catch (err) {
        console.error(err);
        showToast('حدث خطأ أثناء الحفظ');
      } finally {
        setSubmitting(false);
      }
    };
  
    const handleTogglePaid = async (fine) => {
      if (!isAdmin) {
        showToast('سجّل دخول الأدمن لتعديل حالة الدفع');
        return;
      }
      if (fine.amount <= 0) return;
  
      try {
        if (isFirebaseConfigured && db) {
          await updateDoc(doc(db, 'fines', fine.id), { paid: !fine.paid });
        } else {
          setFines((prev) => prev.map((f) => (f.id === fine.id ? { ...f, paid: !f.paid } : f)));
        }
        showToast(!fine.paid ? 'تم تأكيد الدفع' : 'تم التحويل إلى غير مدفوع');
      } catch (err) {
        console.error(err);
        showToast('تعذر تحديث حالة الدفع');
      }
    };
  
    const handleDeleteFine = async (fineId) => {
      if (!isAdmin) return;
      if (!window.confirm('هل أنت متأكد من حذف هذه الغرامة؟')) return;
  
      try {
        if (isFirebaseConfigured && db) {
          await deleteDoc(doc(db, 'fines', fineId));
        } else {
          setFines((prev) => prev.filter((f) => f.id !== fineId));
        }
        showToast('تم حذف الغرامة');
      } catch (err) {
        console.error(err);
        showToast('تعذر الحذف');
      }
    };
  
    const handleCompleteAzima = async () => {
      if (!isAdmin || !stats.isAzimaReady) return;
      const participants = stats.activeZinakhaContributors.map(([name, q]) => `${name} (${Math.round(q * 4)}/4)`);
      const activeZinakhaFines = fines.filter((f) => f.quarters > 0 && !f.cycleArchived);
  
      try {
        if (isFirebaseConfigured && db) {
          await addDoc(collection(db, 'azayem'), {
            participants,
            completedAt: serverTimestamp(),
          });
          await Promise.all(
            activeZinakhaFines.map((f) => updateDoc(doc(db, 'fines', f.id), { cycleArchived: true }))
          );
        } else {
          setAzayem((prev) => [{ id: String(Date.now()), participants, completedAt: Date.now() }, ...prev]);
          setFines((prev) => prev.map((f) => (f.quarters > 0 ? { ...f, cycleArchived: true } : f)));
        }
        showToast('تم تسجيل العزيمة وتصفير عدّاد الدورة!');
      } catch (err) {
        console.error(err);
        showToast('تعذر حفظ العزيمة');
      }
    };
  
    const handleExportPDF = () => {
      window.print();
    };
  
    const filteredStudents = stats.studentsList.filter((s) =>
      s.name.toLowerCase().includes(studentQuery.trim().toLowerCase())
    );
  
    const renderNavLinks = () => (
      <nav className="p-3 space-y-1.5 flex-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`w-full min-h-[46px] flex items-center gap-3 px-3.5 rounded-xl text-sm font-bold transition ${
                active ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
  
        <div className="pt-3 mt-3 border-t border-slate-100">
          <button
            onClick={() => navigate('admin')}
            className={`w-full min-h-[48px] flex items-center justify-between px-3.5 rounded-xl text-sm font-bold transition ${
              page === 'admin'
                ? 'bg-slate-800 text-white ring-2 ring-slate-900/20'
                : 'bg-slate-900 text-white hover:bg-slate-800 active:bg-slate-800'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <ShieldCheck className="w-4 h-4" />
              {isAdmin ? 'لوحة الأدمن (متصل)' : 'لوحة الأدمن'}
            </span>
            {isAdmin && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
          </button>
        </div>
      </nav>
    );
  
    const todayStr = new Date().toLocaleDateString('ar-SY', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  
    return (
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
        {/* Desktop Sidebar */}
        <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-l border-slate-200 sticky top-0 h-screen">
          <div className="p-5 border-b border-slate-100">
            <button
              onClick={() => navigate('home')}
              className="flex items-center gap-3 text-right active:scale-95 transition"
            >
              <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-2xl shadow-sm">
                غ
              </div>
              <div className="leading-tight">
                <h1 className="font-black text-lg text-slate-900">غرامات</h1>
                <p className="text-[10px] font-bold tracking-[0.2em] text-slate-500">GHRAMAT</p>
              </div>
            </button>
          </div>
  
          {renderNavLinks()}
  
          <div className="p-4 border-t border-slate-100 text-[11px] text-slate-400 text-center">
            {isFirebaseConfigured ? 'متصل بـ Firebase Firestore' : 'الوضع التجريبي المحلي'}
          </div>
        </aside>
  
        {/* Mobile & Tablet Header */}
        <header className="no-print lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between">
          <button
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-right active:scale-95 transition"
          >
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-xl shadow-sm">
              غ
            </div>
            <div className="leading-tight">
              <h1 className="font-black text-base text-slate-900">غرامات</h1>
              <p className="text-[10px] font-bold tracking-[0.18em] text-slate-500">GHRAMAT</p>
            </div>
          </button>
  
          <button
            onClick={() => setMenuOpen(true)}
            aria-label="فتح القائمة"
            className="w-11 h-11 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-800 active:bg-slate-100 transition"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>
  
        {/* Mobile Side Drawer Overlay */}
        {menuOpen && (
          <div
            onClick={() => setMenuOpen(false)}
            className="no-print lg:hidden fixed inset-0 bg-slate-900/45 z-40 transition-opacity"
          />
        )}
  
        {/* Mobile Side Drawer */}
        <aside
          className={`no-print lg:hidden fixed top-0 right-0 h-full w-72 max-w-[82vw] bg-white z-50 shadow-2xl transform transition-transform duration-200 flex flex-col ${
            menuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <span className="font-bold text-slate-900">القائمة الرئيسية</span>
            <button
              onClick={() => setMenuOpen(false)}
              aria-label="إغلاق القائمة"
              className="w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
  
          {renderNavLinks()}
  
          <div className="p-4 border-t border-slate-100 text-[11px] text-slate-400 text-center">
            {isFirebaseConfigured ? 'متصل بـ Firebase Firestore' : 'الوضع التجريبي المحلي'}
          </div>
        </aside>
  
        {/* Main Content */}
        <main className="no-print flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-8 pb-12">
          {/* 1. الصفحة الرئيسية */}
          {page === 'home' && (
            <div className="space-y-6">
              {stats.isAzimaReady && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-amber-800 font-black text-sm sm:text-base">
                      <Sparkles className="w-4 h-4" />
                      اكتمل نصاب العزيمة! (4/4)
                    </div>
                    <p className="text-xs sm:text-sm text-amber-900/80 leading-relaxed">
                      الشباب المشاركون:{' '}
                      <strong className="text-amber-950">
                        {stats.activeZinakhaContributors.map(([n, q]) => `${n} (${Math.round(q * 4)}/4)`).join('، ')}
                      </strong>
                    </p>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={handleCompleteAzima}
                      className="w-full sm:w-auto sm:px-5 min-h-[44px] rounded-xl bg-amber-600 text-white text-xs sm:text-sm font-bold hover:bg-amber-700 active:bg-amber-700 transition shrink-0"
                    >
                      تأكيد إتمام العزيمة وتصفير الدورة
                    </button>
                  )}
                </div>
              )}
  
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs sm:text-sm font-medium text-slate-500">صندوق المالية</span>
                    <Wallet className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
                  </div>
                  <p className="text-xl sm:text-2xl font-black text-slate-900" dir="ltr" style={{ textAlign: 'right' }}>
                    {stats.totalPaidMoney.toLocaleString('en-US')}
                  </p>
                  <p className="text-[11px] sm:text-xs font-bold text-emerald-700 mt-0.5">ل.س (هدايا المتفوقين)</p>
                  {stats.totalUnpaidMoney > 0 && (
                    <p className="text-[10px] sm:text-xs text-rose-600 mt-1">
                      غير مدفوع: {stats.totalUnpaidMoney.toLocaleString('en-US')} ل.س
                    </p>
                  )}
                </div>
  
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs sm:text-sm font-medium text-slate-500">صندوق الزناخة</span>
                    <Utensils className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500" />
                  </div>
                  <p className="text-xl sm:text-2xl font-black text-slate-900" dir="ltr" style={{ textAlign: 'right' }}>
                    {stats.filledQuarters} / 4
                  </p>
                  <div className="grid grid-cols-4 gap-1.5 mt-2.5">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={`h-1.5 rounded-full transition-colors ${
                          i < stats.filledQuarters ? 'bg-amber-500' : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-[10px] sm:text-xs text-slate-500 mt-1.5">عزائم مكتملة: {azayem.length}</p>
                </div>
  
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs sm:text-sm font-medium text-slate-500">أكبر مساهم</span>
                    <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                  </div>
                  <p className="text-base sm:text-lg font-black text-slate-900 truncate">{stats.topContributor.name}</p>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                    {stats.topContributor.amount.toLocaleString('en-US')} ل.س
                  </p>
                </div>
  
                <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs sm:text-sm font-medium text-slate-500">أكثر طالب زنخ</span>
                    <Flame className="w-4 h-4 sm:w-5 sm:h-5 text-rose-500" />
                  </div>
                  <p className="text-base sm:text-lg font-black text-slate-900 truncate">{stats.topZinakha.name}</p>
                  <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">{stats.topZinakha.quarters} حصة</p>
                </div>
              </div>
  
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-black text-base sm:text-lg text-slate-900">قائمة آخر العقوبات</h2>
                  <span className="text-xs sm:text-sm text-slate-500">{fines.length} سجل</span>
                </div>
  
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  <div className="grid grid-cols-12 bg-slate-50 border-b border-slate-200 px-3 sm:px-5 py-3 text-[11px] sm:text-xs font-bold text-slate-500">
                    <span className="col-span-4">اسم الطالب</span>
                    <span className="col-span-4">نوع العقوبة</span>
                    <span className="col-span-4 text-left">الكلفة / الحالة</span>
                  </div>
  
                  {loading ? (
                    <div className="p-8 text-center text-xs sm:text-sm text-slate-400">جاري تحميل البيانات...</div>
                  ) : fines.length === 0 ? (
                    <div className="p-8 text-center text-xs sm:text-sm text-slate-400">لا توجد غرامات مسجلة حتى الآن</div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {fines.map((f) => (
                        <div
                          key={f.id}
                          className="grid grid-cols-12 items-center px-3 sm:px-5 py-3 sm:py-3.5 text-xs sm:text-sm gap-1 hover:bg-slate-50/70 transition"
                        >
                          <span className="col-span-4 font-bold text-slate-900 truncate">{f.student}</span>
                          <span className="col-span-4 text-slate-600 truncate">{f.label}</span>
                          <div className="col-span-4 flex items-center justify-end gap-1.5 sm:gap-2">
                            {f.amount > 0 ? (
                              <button
                                onClick={() => handleTogglePaid(f)}
                                className={`min-h-[32px] inline-flex items-center gap-1 font-bold px-2.5 sm:px-3 py-1 rounded-lg transition text-xs ${
                                  f.paid
                                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                                }`}
                              >
                                {f.paid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                                <span>{f.amount} ل.س</span>
                              </button>
                            ) : (
                              <span className="inline-block font-bold px-2.5 sm:px-3 py-1 rounded-lg bg-amber-50 text-amber-700 text-xs">
                                {f.quarters} حصة
                              </span>
                            )}
                            {isAdmin && (
                              <button
                                onClick={() => handleDeleteFine(f.id)}
                                aria-label="حذف"
                                className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
  
          {/* 2. صفحة قائمة الطلاب */}
          {page === 'students' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <h2 className="font-black text-xl sm:text-2xl text-slate-900">قائمة الطلاب</h2>
  
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={studentQuery}
                      onChange={(e) => setStudentQuery(e.target.value)}
                      placeholder="ابحث عن اسم طالب..."
                      className="w-full min-h-[46px] pr-10 pl-4 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                  {isAdmin && (
                    <button
                      onClick={handleExportPDF}
                      className="min-h-[46px] px-3.5 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 hover:bg-slate-800 shrink-0"
                    >
                      <Printer className="w-4 h-4" />
                      <span className="hidden sm:inline">تصدير PDF</span>
                    </button>
                  )}
                </div>
              </div>
  
              {filteredStudents.length === 0 ? (
                <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs sm:text-sm text-slate-400">
                  لا توجد نتائج
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredStudents.map((s) => (
                    <div
                      key={s.name}
                      className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-slate-900 text-sm sm:text-base">{s.name}</p>
                        <p className="text-xs text-slate-500 mt-1">
                          مدفوع: <strong className="text-emerald-700">{s.paid} ل.س</strong>
                          {' • '}
                          باقي: <strong className="text-rose-600">{s.owed} ل.س</strong>
                        </p>
                      </div>
                      <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 shrink-0">
                        {s.zinakha} حصة
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
  
          {/* 3. صفحة لائحة العقوبات */}
          {page === 'rules' && (
            <div className="space-y-5">
              <h2 className="font-black text-xl sm:text-2xl text-slate-900">لائحة العقوبات</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">1. غرامة التأخير</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    <strong>30 ليرة سوري</strong> لكل دقيقة تأخير. تذهب مباشرة لصندوق هدايا المتفوقين.
                  </p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">2. غرامة المذاكرة</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    الحصول على علامة أقل من 75%: <strong>135 ليرة سوري</strong>.
                    <br />
                    الغياب عن المذاكرة: <strong>540 ليرة سوري</strong>.
                  </p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">3. غرامة الزناخة</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    بدون دفع مالي مباشر؛ يُسجَّل على الطالب ربع حصة (1/4) أو أكثر حسب شدة الزناخة. كل{' '}
                    <strong>4 أرباع (حصة كاملة)</strong> تعني عزيمة للصف!
                  </p>
                </div>
              </div>
            </div>
          )}
  
          {/* 4. صفحة عن الموقع */}
          {page === 'about' && (
            <div className="space-y-5 max-w-3xl">
              <h2 className="font-black text-xl sm:text-2xl text-slate-900">عن الموقع</h2>
              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                <p>
                  <strong className="text-slate-900">غرامات (GHRAMAT)</strong> هو تطبيق ويب لإدارة غرامات حصة الرياضيات
                  بكل شفافية وروح مرحة.
                </p>
                <p>
                  تُجمع كل الغرامات المالية في <strong className="text-slate-900">صندوق هدايا المتفوقين</strong>، بينما
                  تُحسب غرامات الزناخة لتنظيم عزائم الصف.
                </p>
              </div>
  
              {azayem.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-bold text-sm sm:text-base text-slate-900">أرشيف العزائم المكتملة</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {azayem.map((a, idx) => (
                      <div
                        key={a.id}
                        className="bg-white p-4 rounded-2xl border border-slate-200 text-xs sm:text-sm text-slate-600"
                      >
                        <strong className="text-slate-900">عزيمة #{azayem.length - idx}:</strong>{' '}
                        {Array.isArray(a.participants) ? a.participants.join('، ') : ''}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
  
          {/* 5. صفحة الأدمن المستقلة */}
          {page === 'admin' && (
            <div className="space-y-5">
              {!isAdmin ? (
                <div className="max-w-md mx-auto bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <div className="text-center space-y-1">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-900 flex items-center justify-center mx-auto mb-2">
                      <Lock className="w-6 h-6" />
                    </div>
                    <h2 className="font-black text-lg sm:text-xl text-slate-900">تسجيل دخول الأدمن</h2>
                    <p className="text-xs sm:text-sm text-slate-500">
                      صفحة خاصة بالأستاذ أو المشرف لإضافة الغرامات وإدارة الطلاب وتصدير التقارير
                    </p>
                  </div>
  
                  <form onSubmit={handleLogin} className="space-y-3">
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="أدخل كلمة سر الأدمن"
                      required
                      className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                    {loginError && <p className="text-xs font-bold text-rose-600">{loginError}</p>}
                    <button
                      type="submit"
                      className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 active:bg-slate-800 transition"
                    >
                      دخول
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-black text-xl sm:text-2xl text-slate-900">لوحة الإدارة</h2>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleExportPDF}
                        className="min-h-[40px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-white bg-slate-900 px-3.5 rounded-xl hover:bg-slate-800 transition"
                      >
                        <Printer className="w-4 h-4" />
                        تصدير PDF
                      </button>
                      <button
                        onClick={handleLogout}
                        className="min-h-[40px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-rose-700 bg-rose-50 px-3.5 rounded-xl hover:bg-rose-100 transition"
                      >
                        <LogOut className="w-4 h-4" />
                        خروج
                      </button>
                    </div>
                  </div>
  
                  {!isFirebaseConfigured && (
                    <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-2xl p-4 text-xs sm:text-sm leading-relaxed">
                      <strong>ملاحظة:</strong> التطبيق يعمل حالياً على التخزين المحلي (Demo). للمزامنة مع جوالات كل
                      الطلاب، الصق إعدادات مشروعك في <code className="font-mono font-bold">src/firebase.js</code>.
                    </div>
                  )}
  
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
                    {/* نموذج تسجيل غرامة بقائمة منسدلة */}
                    <form
                      onSubmit={handleAddFine}
                      className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4"
                    >
                      <h3 className="font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                        <PlusCircle className="w-4 h-4" />
                        تسجيل غرامة جديدة
                      </h3>
  
                      <div>
                        <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1.5">اختر الطالب</label>
                        <select
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          required
                          className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                        >
                          <option value="">-- اختر اسم الطالب --</option>
                          {students.map((st) => (
                            <option key={st.id} value={st.name}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                        {students.length === 0 && (
                          <p className="text-[11px] text-amber-700 mt-1">
                            أضف أسماء طلاب الصف أولاً من بطاقة "إدارة طلاب الصف".
                          </p>
                        )}
                      </div>
  
                      <div>
                        <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1.5">نوع الغرامة</label>
                        <select
                          value={fineType}
                          onChange={(e) => setFineType(e.target.value)}
                          className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                        >
                          <option value="delay">تأخير (30 ل.س / دقيقة)</option>
                          <option value="exam">مذاكرة أقل من 75% (135 ل.س)</option>
                          <option value="absent">غياب عن المذاكرة (540 ل.س)</option>
                          <option value="zinakha">زناخة (حصص للعزيمة)</option>
                        </select>
                      </div>
  
                      {fineType === 'delay' && (
                        <div>
                          <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1.5">
                            عدد دقائق التأخير (الكلفة: {(parseInt(delayMinutes, 10) || 0) * FINE_RATES.delayPerMinute} ل.س)
                          </label>
                          <input
                            type="number"
                            min="1"
                            value={delayMinutes}
                            onChange={(e) => setDelayMinutes(e.target.value)}
                            className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900"
                          />
                        </div>
                      )}
  
                      {fineType === 'zinakha' && (
                        <div>
                          <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1.5">مقدار الحصة</label>
                          <select
                            value={zinakhaQuarters}
                            onChange={(e) => setZinakhaQuarters(e.target.value)}
                            className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                          >
                            <option value={0.25}>ربع حصة (1/4)</option>
                            <option value={0.5}>ضعفين / نص حصة (2/4)</option>
                            <option value={0.75}>ثلاث أرباع (3/4)</option>
                            <option value={1}>حصة كاملة (4/4)</option>
                          </select>
                        </div>
                      )}
  
                      <button
                        type="submit"
                        disabled={submitting || students.length === 0}
                        className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 active:bg-slate-800 disabled:opacity-50 transition"
                      >
                        {submitting ? 'جاري الحفظ...' : 'حفظ الغرامة'}
                      </button>
                    </form>
  
                    {/* بطاقة إدارة أسماء طلاب الصف (Firestore) */}
                    <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                      <h3 className="font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                        <UserPlus className="w-4 h-4" />
                        إدارة طلاب الصف ({students.length})
                      </h3>
  
                      <form onSubmit={handleAddStudent} className="flex gap-2">
                        <input
                          type="text"
                          value={newStudentName}
                          onChange={(e) => setNewStudentName(e.target.value)}
                          placeholder="أدخل اسم الطالب الجديد"
                          required
                          className="flex-1 min-h-[46px] px-3.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900"
                        />
                        <button
                          type="submit"
                          disabled={addingStudent}
                          className="min-h-[46px] px-4 rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 disabled:opacity-50 shrink-0"
                        >
                          إضافة
                        </button>
                      </form>
  
                      {students.length === 0 ? (
                        <p className="text-xs text-slate-400 text-center py-4">لا يوجد طلاب مضافون بعد</p>
                      ) : (
                        <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto border border-slate-100 rounded-xl">
                          {students.map((st) => (
                            <div key={st.id} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                              <span className="font-bold text-slate-800">{st.name}</span>
                              <button
                                type="button"
                                onClick={() => handleDeleteStudent(st)}
                                aria-label={`حذف ${st.name}`}
                                className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
  
        {/* نسخة الطباعة / PDF (تظهر فقط عند الطباعة) */}
        <section className="print-only hidden p-6 text-slate-900" dir="rtl">
          <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4 mb-5">
            <div>
              <h1 className="text-2xl font-black">تقرير غرامات الصف — غرامات.app</h1>
              <p className="text-sm text-slate-600 mt-1">تاريخ التقرير: {todayStr}</p>
            </div>
            <div className="text-left text-sm space-y-0.5">
              <p>
                <strong>صندوق هدايا المتفوقين:</strong> {stats.totalPaidMoney.toLocaleString('en-US')} ل.س
              </p>
              <p>
                <strong>غير مدفوع:</strong> {stats.totalUnpaidMoney.toLocaleString('en-US')} ل.س
              </p>
            </div>
          </div>
  
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-3 py-2 text-right">#</th>
                <th className="border border-slate-300 px-3 py-2 text-right">اسم الطالب</th>
                <th className="border border-slate-300 px-3 py-2 text-right">المدفوع (ل.س)</th>
                <th className="border border-slate-300 px-3 py-2 text-right">الباقي (ل.س)</th>
                <th className="border border-slate-300 px-3 py-2 text-right">حصص الزناخة</th>
                <th className="border border-slate-300 px-3 py-2 text-right">الإجمالي المالي</th>
              </tr>
            </thead>
            <tbody>
              {stats.studentsList.map((s, idx) => (
                <tr key={s.name}>
                  <td className="border border-slate-300 px-3 py-2">{idx + 1}</td>
                  <td className="border border-slate-300 px-3 py-2 font-bold">{s.name}</td>
                  <td className="border border-slate-300 px-3 py-2">{s.paid.toLocaleString('en-US')}</td>
                  <td className="border border-slate-300 px-3 py-2">{s.owed.toLocaleString('en-US')}</td>
                  <td className="border border-slate-300 px-3 py-2">{s.zinakha}</td>
                  <td className="border border-slate-300 px-3 py-2 font-bold">
                    {(s.paid + s.owed).toLocaleString('en-US')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
  
        {/* Toast Notification */}
        {toast && (
          <div className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow-lg whitespace-nowrap">
            {toast}
          </div>
        )}
      </div>
    );
  }
  
  ShieldCheck,
  Wallet,
  Utensils,
  Trophy,
  Flame,
  Lock,
  LogOut,
  PlusCircle,
  Trash2,
  CheckCircle2,
  Clock,
  Sparkles,
  Search,
} from 'lucide-react';
import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';
import { ADMIN_PASSWORD, FINE_RATES } from './config';

const DEMO_FINES = [
  {
    id: '1',
    student: 'عمر',
    type: 'delay',
    label: 'تأخير (5 د)',
    amount: 150,
    quarters: 0,
    paid: true,
    cycleArchived: false,
    createdAt: Date.now() - 400000,
  },
  {
    id: '2',
    student: 'سعيد',
    type: 'exam',
    label: 'مذاكرة (<75%)',
    amount: 135,
    quarters: 0,
    paid: false,
    cycleArchived: false,
    createdAt: Date.now() - 300000,
  },
  {
    id: '3',
    student: 'خالد',
    type: 'zinakha',
    label: 'زناخة (1/4)',
    amount: 0,
    quarters: 0.25,
    paid: true,
    cycleArchived: false,
    createdAt: Date.now() - 200000,
  },
  {
    id: '4',
    student: 'محمود',
    type: 'absent',
    label: 'غياب مذاكرة',
    amount: 540,
    quarters: 0,
    paid: true,
    cycleArchived: false,
    createdAt: Date.now() - 100000,
  },
];

const STORAGE_FINES_KEY = 'ghramat_fines_v1';
const STORAGE_AZAYEM_KEY = 'ghramat_azayem_v1';

const NAV_ITEMS = [
  { id: 'home', label: 'الرئيسية', icon: LayoutDashboard },
  { id: 'students', label: 'قائمة الطلاب', icon: Users },
  { id: 'rules', label: 'لائحة العقوبات', icon: ScrollText },
  { id: 'about', label: 'عن الموقع', icon: Info },
];

export default function App() {
  const [page, setPage] = useState(() =>
    window.location.hash === '#admin' ? 'admin' : 'home'
  );
  const [menuOpen, setMenuOpen] = useState(false);

  // بيانات الغرامات والعزائم
  const [fines, setFines] = useState([]);
  const [azayem, setAzayem] = useState([]);
  const [loading, setLoading] = useState(true);

  // حالة الأدمن
  const [isAdmin, setIsAdmin] = useState(
    () => sessionStorage.getItem('ghramat_admin') === '1'
  );
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // نموذج إضافة غرامة
  const [studentName, setStudentName] = useState('');
  const [fineType, setFineType] = useState('delay');
  const [delayMinutes, setDelayMinutes] = useState(5);
  const [zinakhaQuarters, setZinakhaQuarters] = useState(0.25);
  const [submitting, setSubmitting] = useState(false);

  // بحث قائمة الطلاب
  const [studentQuery, setStudentQuery] = useState('');

  // إشعار سريع (Toast)
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  // مزامنة الهاش في الرابط (#admin)
  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#admin') setPage('admin');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // جلب البيانات من Firestore أو localStorage
  useEffect(() => {
    if (isFirebaseConfigured && db) {
      const qFines = query(
        collection(db, 'fines'),
        orderBy('createdAt', 'desc')
      );
      const unsubFines = onSnapshot(
        qFines,
        (snap) => {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          setFines(list);
          setLoading(false);
        },
        (err) => {
          console.error('Firestore fines error:', err);
          setLoading(false);
        }
      );

      const qAzayem = query(
        collection(db, 'azayem'),
        orderBy('completedAt', 'desc')
      );
      const unsubAzayem = onSnapshot(qAzayem, (snap) => {
        setAzayem(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      });

      return () => {
        unsubFines();
        unsubAzayem();
      };
    } else {
      const savedFines = localStorage.getItem(STORAGE_FINES_KEY);
      const savedAzayem = localStorage.getItem(STORAGE_AZAYEM_KEY);
      setFines(savedFines ? JSON.parse(savedFines) : DEMO_FINES);
      setAzayem(savedAzayem ? JSON.parse(savedAzayem) : []);
      setLoading(false);
    }
  }, []);

  // حفظ محلي عند الوضع التجريبي
  useEffect(() => {
    if (!isFirebaseConfigured && !loading) {
      localStorage.setItem(STORAGE_FINES_KEY, JSON.stringify(fines));
      localStorage.setItem(STORAGE_AZAYEM_KEY, JSON.stringify(azayem));
    }
  }, [fines, azayem, loading]);

  // حساب الإحصائيات
  const stats = useMemo(() => {
    let totalPaidMoney = 0;
    let totalUnpaidMoney = 0;
    let activeZinakhaQuarters = 0;
    const activeZinakhaContributors = {};
    const studentsMap = {};

    fines.forEach((f) => {
      if (!studentsMap[f.student]) {
        studentsMap[f.student] = {
          name: f.student,
          paid: 0,
          owed: 0,
          zinakha: 0,
          count: 0,
        };
      }
      studentsMap[f.student].count += 1;

      if (f.amount > 0) {
        if (f.paid) {
          totalPaidMoney += f.amount;
          studentsMap[f.student].paid += f.amount;
        } else {
          totalUnpaidMoney += f.amount;
          studentsMap[f.student].owed += f.amount;
        }
      }

      if (f.quarters > 0) {
        studentsMap[f.student].zinakha += f.quarters;
        if (!f.cycleArchived) {
          activeZinakhaQuarters += f.quarters;
          activeZinakhaContributors[f.student] =
            (activeZinakhaContributors[f.student] || 0) + f.quarters;
        }
      }
    });

    const studentsList = Object.values(studentsMap).sort(
      (a, b) => b.paid + b.owed - (a.paid + a.owed)
    );

    let topContributor = { name: '—', amount: 0 };
    let topZinakha = { name: '—', quarters: 0 };

    studentsList.forEach((s) => {
      if (s.paid > topContributor.amount)
        topContributor = { name: s.name, amount: s.paid };
      if (s.zinakha > topZinakha.quarters)
        topZinakha = { name: s.name, quarters: s.zinakha };
    });

    const filledQuarters = Math.min(4, Math.round(activeZinakhaQuarters * 4));
    const isAzimaReady = activeZinakhaQuarters >= 1;

    return {
      totalPaidMoney,
      totalUnpaidMoney,
      activeZinakhaQuarters,
      filledQuarters,
      isAzimaReady,
      activeZinakhaContributors: Object.entries(activeZinakhaContributors),
      studentsList,
      topContributor,
      topZinakha,
    };
  }, [fines]);

  const navigate = (target) => {
    setPage(target);
    setMenuOpen(false);
    window.history.replaceState(null, '', target === 'admin' ? '#admin' : '#');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setIsAdmin(true);
      sessionStorage.setItem('ghramat_admin', '1');
      setPassword('');
      setLoginError('');
      showToast('تم تسجيل دخول الأدمن بنجاح');
    } else {
      setLoginError('كلمة السر غير صحيحة');
    }
  };

  const handleLogout = () => {
    setIsAdmin(false);
    sessionStorage.removeItem('ghramat_admin');
    showToast('تم تسجيل الخروج');
  };

  const handleAddFine = async (e) => {
    e.preventDefault();
    if (!isAdmin || !studentName.trim()) return;
    setSubmitting(true);

    const cleanName = studentName.trim();
    let label = '';
    let amount = 0;
    let quarters = 0;

    if (fineType === 'delay') {
      const mins = Math.max(1, parseInt(delayMinutes, 10) || 1);
      label = `تأخير (${mins} د)`;
      amount = mins * FINE_RATES.delayPerMinute;
    } else if (fineType === 'exam') {
      label = 'مذاكرة (<75%)';
      amount = FINE_RATES.examLow;
    } else if (fineType === 'absent') {
      label = 'غياب مذاكرة';
      amount = FINE_RATES.examAbsent;
    } else {
      quarters = parseFloat(zinakhaQuarters);
      label = `زناخة (${Math.round(quarters * 4)}/4)`;
    }

    const newFine = {
      student: cleanName,
      type: fineType,
      label,
      amount,
      quarters,
      paid: fineType === 'zinakha',
      cycleArchived: false,
      createdAt: isFirebaseConfigured ? serverTimestamp() : Date.now(),
    };

    try {
      if (isFirebaseConfigured && db) {
        await addDoc(collection(db, 'fines'), newFine);
      } else {
        setFines((prev) => [{ id: String(Date.now()), ...newFine }, ...prev]);
      }
      setStudentName('');
      showToast('تم تسجيل الغرامة بنجاح');
      navigate('home');
    } catch (err) {
      console.error(err);
      showToast('حدث خطأ أثناء الحفظ');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePaid = async (fine) => {
    if (!isAdmin) {
      showToast('سجّل دخول الأدمن لتعديل حالة الدفع');
      return;
    }
    if (fine.amount <= 0) return;

    try {
      if (isFirebaseConfigured && db) {
        await updateDoc(doc(db, 'fines', fine.id), { paid: !fine.paid });
      } else {
        setFines((prev) =>
          prev.map((f) => (f.id === fine.id ? { ...f, paid: !f.paid } : f))
        );
      }
      showToast(!fine.paid ? 'تم تأكيد الدفع' : 'تم التحويل إلى غير مدفوع');
    } catch (err) {
      console.error(err);
      showToast('تعذر تحديث حالة الدفع');
    }
  };

  const handleDeleteFine = async (fineId) => {
    if (!isAdmin) return;
    if (!window.confirm('هل أنت متأكد من حذف هذه الغرامة؟')) return;

    try {
      if (isFirebaseConfigured && db) {
        await deleteDoc(doc(db, 'fines', fineId));
      } else {
        setFines((prev) => prev.filter((f) => f.id !== fineId));
      }
      showToast('تم حذف الغرامة');
    } catch (err) {
      console.error(err);
      showToast('تعذر الحذف');
    }
  };

  const handleCompleteAzima = async () => {
    if (!isAdmin || !stats.isAzimaReady) return;
    const participants = stats.activeZinakhaContributors.map(
      ([name, q]) => `${name} (${Math.round(q * 4)}/4)`
    );
    const activeZinakhaFines = fines.filter(
      (f) => f.quarters > 0 && !f.cycleArchived
    );

    try {
      if (isFirebaseConfigured && db) {
        await addDoc(collection(db, 'azayem'), {
          participants,
          completedAt: serverTimestamp(),
        });
        await Promise.all(
          activeZinakhaFines.map((f) =>
            updateDoc(doc(db, 'fines', f.id), { cycleArchived: true })
          )
        );
      } else {
        setAzayem((prev) => [
          { id: String(Date.now()), participants, completedAt: Date.now() },
          ...prev,
        ]);
        setFines((prev) =>
          prev.map((f) => (f.quarters > 0 ? { ...f, cycleArchived: true } : f))
        );
      }
      showToast('تم تسجيل العزيمة وتصفير عدّاد الدورة!');
    } catch (err) {
      console.error(err);
      showToast('تعذر حفظ العزيمة');
    }
  };

  const filteredStudents = stats.studentsList.filter((s) =>
    s.name.toLowerCase().includes(studentQuery.trim().toLowerCase())
  );

  const renderNavLinks = () => (
    <nav className="p-3 space-y-1.5 flex-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = page === item.id;
        return (
          <button
            key={item.id}
            onClick={() => navigate(item.id)}
            className={`w-full min-h-[46px] flex items-center gap-3 px-3.5 rounded-xl text-sm font-bold transition ${
              active
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Icon className="w-4 h-4" />
            {item.label}
          </button>
        );
      })}

      <div className="pt-3 mt-3 border-t border-slate-100">
        <button
          onClick={() => navigate('admin')}
          className={`w-full min-h-[48px] flex items-center justify-between px-3.5 rounded-xl text-sm font-bold transition ${
            page === 'admin'
              ? 'bg-slate-800 text-white ring-2 ring-slate-900/20'
              : 'bg-slate-900 text-white hover:bg-slate-800 active:bg-slate-800'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4" />
            {isAdmin ? 'لوحة الأدمن (متصل)' : 'لوحة الأدمن'}
          </span>
          {isAdmin && <span className="w-2 h-2 rounded-full bg-emerald-400" />}
        </button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar (lg وأكبر) */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-l border-slate-200 sticky top-0 h-screen">
        <div className="p-5 border-b border-slate-100">
          <button
            onClick={() => navigate('home')}
            className="flex items-center gap-3 text-right active:scale-95 transition"
          >
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-2xl shadow-sm">
              غ
            </div>
            <div className="leading-tight">
              <h1 className="font-black text-lg text-slate-900">غرامات</h1>
              <p className="text-[10px] font-bold tracking-[0.2em] text-slate-500">
                GHRAMAT
              </p>
            </div>
          </button>
        </div>

        {renderNavLinks()}

        <div className="p-4 border-t border-slate-100 text-[11px] text-slate-400 text-center">
          {isFirebaseConfigured
            ? 'متصل بـ Firebase Firestore'
            : 'الوضع التجريبي المحلي'}
        </div>
      </aside>

      {/* Mobile & Tablet Top Header (أصغر من lg) */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between">
        <button
          onClick={() => navigate('home')}
          className="flex items-center gap-2.5 text-right active:scale-95 transition"
        >
          <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-xl shadow-sm">
            غ
          </div>
          <div className="leading-tight">
            <h1 className="font-black text-base text-slate-900">غرامات</h1>
            <p className="text-[10px] font-bold tracking-[0.18em] text-slate-500">
              GHRAMAT
            </p>
          </div>
        </button>

        <button
          onClick={() => setMenuOpen(true)}
          aria-label="فتح القائمة"
          className="w-11 h-11 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-800 active:bg-slate-100 transition"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile Side Drawer Overlay */}
      {menuOpen && (
        <div
          onClick={() => setMenuOpen(false)}
          className="lg:hidden fixed inset-0 bg-slate-900/45 z-40 transition-opacity"
        />
      )}

      {/* Mobile Side Drawer */}
      <aside
        className={`lg:hidden fixed top-0 right-0 h-full w-72 max-w-[82vw] bg-white z-50 shadow-2xl transform transition-transform duration-200 flex flex-col ${
          menuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <span className="font-bold text-slate-900">القائمة الرئيسية</span>
          <button
            onClick={() => setMenuOpen(false)}
            aria-label="إغلاق القائمة"
            className="w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {renderNavLinks()}

        <div className="p-4 border-t border-slate-100 text-[11px] text-slate-400 text-center">
          {isFirebaseConfigured
            ? 'متصل بـ Firebase Firestore'
            : 'الوضع التجريبي المحلي'}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 lg:py-8 pb-12">
        {/* 1. الصفحة الرئيسية */}
        {page === 'home' && (
          <div className="space-y-6">
            {/* بطاقة تنبيه العزيمة عند اكتمال 4/4 */}
            {stats.isAzimaReady && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-amber-800 font-black text-sm sm:text-base">
                    <Sparkles className="w-4 h-4" />
                    اكتمل نصاب العزيمة! (4/4)
                  </div>
                  <p className="text-xs sm:text-sm text-amber-900/80 leading-relaxed">
                    الشباب المشاركون:{' '}
                    <strong className="text-amber-950">
                      {stats.activeZinakhaContributors
                        .map(([n, q]) => `${n} (${Math.round(q * 4)}/4)`)
                        .join('، ')}
                    </strong>
                  </p>
                </div>
                {isAdmin && (
                  <button
                    onClick={handleCompleteAzima}
                    className="w-full sm:w-auto sm:px-5 min-h-[44px] rounded-xl bg-amber-600 text-white text-xs sm:text-sm font-bold hover:bg-amber-700 active:bg-amber-700 transition shrink-0"
                  >
                    تأكيد إتمام العزيمة وتصفير الدورة
                  </button>
                )}
              </div>
            )}

            {/* شبكة الإحصائيات: 2x2 على الجوال والآيباد، 4 أعمدة على اللابتوب */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {/* صندوق المالية */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs sm:text-sm font-medium text-slate-500">
                    صندوق المالية
                  </span>
                  <Wallet className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600" />
                </div>
                <p
                  className="text-xl sm:text-2xl font-black text-slate-900"
                  dir="ltr"
                  style={{ textAlign: 'right' }}
                >
                  {stats.totalPaidMoney.toLocaleString('en-US')}
                </p>
                <p className="text-[11px] sm:text-xs font-bold text-emerald-700 mt-0.5">
                  ل.س (هدايا المتفوقين)
                </p>
                {stats.totalUnpaidMoney > 0 && (
                  <p className="text-[10px] sm:text-xs text-rose-600 mt-1">
                    غير مدفوع: {stats.totalUnpaidMoney.toLocaleString('en-US')}{' '}
                    ل.س
                  </p>
                )}
              </div>

              {/* صندوق الزناخة */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs sm:text-sm font-medium text-slate-500">
                    صندوق الزناخة
                  </span>
                  <Utensils className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500" />
                </div>
                <p
                  className="text-xl sm:text-2xl font-black text-slate-900"
                  dir="ltr"
                  style={{ textAlign: 'right' }}
                >
                  {stats.filledQuarters} / 4
                </p>
                <div className="grid grid-cols-4 gap-1.5 mt-2.5">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className={`h-1.5 rounded-full transition-colors ${
                        i < stats.filledQuarters
                          ? 'bg-amber-500'
                          : 'bg-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <p className="text-[10px] sm:text-xs text-slate-500 mt-1.5">
                  عزائم مكتملة: {azayem.length}
                </p>
              </div>

              {/* أكبر مساهم */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs sm:text-sm font-medium text-slate-500">
                    أكبر مساهم
                  </span>
                  <Trophy className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
                </div>
                <p className="text-base sm:text-lg font-black text-slate-900 truncate">
                  {stats.topContributor.name}
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                  {stats.topContributor.amount.toLocaleString('en-US')} ل.س
                </p>
              </div>

              {/* أكثر طالب زنخ */}
              <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs sm:text-sm font-medium text-slate-500">
                    أكثر طالب زنخ
                  </span>
                  <Flame className="w-4 h-4 sm:w-5 sm:h-5 text-rose-500" />
                </div>
                <p className="text-base sm:text-lg font-black text-slate-900 truncate">
                  {stats.topZinakha.name}
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5">
                  {stats.topZinakha.quarters} حصة
                </p>
              </div>
            </div>

            {/* قائمة آخر العقوبات */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-black text-base sm:text-lg text-slate-900">
                  قائمة آخر العقوبات
                </h2>
                <span className="text-xs sm:text-sm text-slate-500">
                  {fines.length} سجل
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                <div className="grid grid-cols-12 bg-slate-50 border-b border-slate-200 px-3 sm:px-5 py-3 text-[11px] sm:text-xs font-bold text-slate-500">
                  <span className="col-span-4">اسم الطالب</span>
                  <span className="col-span-4">نوع العقوبة</span>
                  <span className="col-span-4 text-left">الكلفة / الحالة</span>
                </div>

                {loading ? (
                  <div className="p-8 text-center text-xs sm:text-sm text-slate-400">
                    جاري تحميل البيانات...
                  </div>
                ) : fines.length === 0 ? (
                  <div className="p-8 text-center text-xs sm:text-sm text-slate-400">
                    لا توجد غرامات مسجلة حتى الآن
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {fines.map((f) => (
                      <div
                        key={f.id}
                        className="grid grid-cols-12 items-center px-3 sm:px-5 py-3 sm:py-3.5 text-xs sm:text-sm gap-1 hover:bg-slate-50/70 transition"
                      >
                        <span className="col-span-4 font-bold text-slate-900 truncate">
                          {f.student}
                        </span>
                        <span className="col-span-4 text-slate-600 truncate">
                          {f.label}
                        </span>
                        <div className="col-span-4 flex items-center justify-end gap-1.5 sm:gap-2">
                          {f.amount > 0 ? (
                            <button
                              onClick={() => handleTogglePaid(f)}
                              className={`min-h-[32px] inline-flex items-center gap-1 font-bold px-2.5 sm:px-3 py-1 rounded-lg transition text-xs ${
                                f.paid
                                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                  : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                              }`}
                            >
                              {f.paid ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : (
                                <Clock className="w-3.5 h-3.5" />
                              )}
                              <span>{f.amount} ل.س</span>
                            </button>
                          ) : (
                            <span className="inline-block font-bold px-2.5 sm:px-3 py-1 rounded-lg bg-amber-50 text-amber-700 text-xs">
                              {f.quarters} حصة
                            </span>
                          )}
                          {isAdmin && (
                            <button
                              onClick={() => handleDeleteFine(f.id)}
                              aria-label="حذف"
                              className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 2. صفحة قائمة الطلاب */}
        {page === 'students' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h2 className="font-black text-xl sm:text-2xl text-slate-900">
                قائمة الطلاب
              </h2>

              <div className="relative w-full sm:max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="ابحث عن اسم طالب..."
                  className="w-full min-h-[46px] pr-10 pl-4 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>

            {filteredStudents.length === 0 ? (
              <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-xs sm:text-sm text-slate-400">
                لا توجد نتائج
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredStudents.map((s) => (
                  <div
                    key={s.name}
                    className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-slate-900 text-sm sm:text-base">
                        {s.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        مدفوع:{' '}
                        <strong className="text-emerald-700">
                          {s.paid} ل.س
                        </strong>
                        {' • '}
                        باقي:{' '}
                        <strong className="text-rose-600">{s.owed} ل.س</strong>
                      </p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 shrink-0">
                      {s.zinakha} حصة
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. صفحة لائحة العقوبات */}
        {page === 'rules' && (
          <div className="space-y-5">
            <h2 className="font-black text-xl sm:text-2xl text-slate-900">
              لائحة العقوبات
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  1. غرامة التأخير
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  <strong>30 ليرة سوري</strong> لكل دقيقة تأخير. تذهب مباشرة
                  لصندوق هدايا المتفوقين.
                </p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  2. غرامة المذاكرة
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  الحصول على علامة أقل من 75%: <strong>135 ليرة سوري</strong>.
                  <br />
                  الغياب عن المذاكرة: <strong>540 ليرة سوري</strong>.
                </p>
              </div>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                  3. غرامة الزناخة
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  بدون دفع مالي مباشر؛ يُسجَّل على الطالب ربع حصة (1/4) أو أكثر
                  حسب شدة الزناخة. كل <strong>4 أرباع (حصة كاملة)</strong> تعني
                  عزيمة للصف!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 4. صفحة عن الموقع */}
        {page === 'about' && (
          <div className="space-y-5 max-w-3xl">
            <h2 className="font-black text-xl sm:text-2xl text-slate-900">
              عن الموقع
            </h2>
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              <p>
                <strong className="text-slate-900">غرامات (GHRAMAT)</strong> هو
                تطبيق ويب لإدارة غرامات حصة الرياضيات بكل شفافية وروح مرحة.
              </p>
              <p>
                تُجمع كل الغرامات المالية في{' '}
                <strong className="text-slate-900">
                  صندوق هدايا المتفوقين
                </strong>
                ، بينما تُحسب غرامات الزناخة لتنظيم عزائم الصف.
              </p>
            </div>

            {azayem.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="font-bold text-sm sm:text-base text-slate-900">
                  أرشيف العزائم المكتملة
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {azayem.map((a, idx) => (
                    <div
                      key={a.id}
                      className="bg-white p-4 rounded-2xl border border-slate-200 text-xs sm:text-sm text-slate-600"
                    >
                      <strong className="text-slate-900">
                        عزيمة #{azayem.length - idx}:
                      </strong>{' '}
                      {Array.isArray(a.participants)
                        ? a.participants.join('، ')
                        : ''}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. صفحة الأدمن المستقلة */}
        {page === 'admin' && (
          <div className="space-y-5">
            {!isAdmin ? (
              <div className="max-w-md mx-auto bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                <div className="text-center space-y-1">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-900 flex items-center justify-center mx-auto mb-2">
                    <Lock className="w-6 h-6" />
                  </div>
                  <h2 className="font-black text-lg sm:text-xl text-slate-900">
                    تسجيل دخول الأدمن
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500">
                    صفحة خاصة بالأستاذ أو المشرف لإضافة الغرامات وتحديث الدفع
                  </p>
                </div>

                <form onSubmit={handleLogin} className="space-y-3">
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="أدخل كلمة سر الأدمن"
                    required
                    className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900"
                  />
                  {loginError && (
                    <p className="text-xs font-bold text-rose-600">
                      {loginError}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 active:bg-slate-800 transition"
                  >
                    دخول
                  </button>
                </form>
              </div>
            ) : (
              <div className="max-w-xl mx-auto space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-black text-xl sm:text-2xl text-slate-900">
                    لوحة الإدارة
                  </h2>
                  <button
                    onClick={handleLogout}
                    className="min-h-[40px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-rose-700 bg-rose-50 px-3.5 rounded-xl hover:bg-rose-100 active:bg-rose-100 transition"
                  >
                    <LogOut className="w-4 h-4" />
                    خروج
                  </button>
                </div>

                {!isFirebaseConfigured && (
                  <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-2xl p-4 text-xs sm:text-sm leading-relaxed">
                    <strong>ملاحظة:</strong> التطبيق يعمل حالياً على التخزين
                    المحلي (Demo). للمزامنة مع جوالات كل الطلاب، الصق إعدادات
                    مشروعك في{' '}
                    <code className="font-mono font-bold">src/firebase.js</code>
                    .
                  </div>
                )}

                <form
                  onSubmit={handleAddFine}
                  className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4"
                >
                  <h3 className="font-bold text-sm sm:text-base text-slate-900 flex items-center gap-2">
                    <PlusCircle className="w-4 h-4" />
                    تسجيل غرامة جديدة
                  </h3>

                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1.5">
                      اسم الطالب
                    </label>
                    <input
                      type="text"
                      list="students-datalist"
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      placeholder="مثال: أحمد"
                      required
                      className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                    <datalist id="students-datalist">
                      {stats.studentsList.map((s) => (
                        <option key={s.name} value={s.name} />
                      ))}
                    </datalist>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1.5">
                      نوع الغرامة
                    </label>
                    <select
                      value={fineType}
                      onChange={(e) => setFineType(e.target.value)}
                      className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                    >
                      <option value="delay">تأخير (30 ل.س / دقيقة)</option>
                      <option value="exam">مذاكرة أقل من 75% (135 ل.س)</option>
                      <option value="absent">غياب عن المذاكرة (540 ل.س)</option>
                      <option value="zinakha">زناخة (حصص للعزيمة)</option>
                    </select>
                  </div>

                  {fineType === 'delay' && (
                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1.5">
                        عدد دقائق التأخير (الكلفة:{' '}
                        {(parseInt(delayMinutes, 10) || 0) *
                          FINE_RATES.delayPerMinute}{' '}
                        ل.س)
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={delayMinutes}
                        onChange={(e) => setDelayMinutes(e.target.value)}
                        className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                  )}

                  {fineType === 'zinakha' && (
                    <div>
                      <label className="block text-xs sm:text-sm font-bold text-slate-600 mb-1.5">
                        مقدار الحصة
                      </label>
                      <select
                        value={zinakhaQuarters}
                        onChange={(e) => setZinakhaQuarters(e.target.value)}
                        className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
                      >
                        <option value={0.25}>ربع حصة (1/4)</option>
                        <option value={0.5}>ضعفين / نص حصة (2/4)</option>
                        <option value={0.75}>ثلاث أرباع (3/4)</option>
                        <option value={1}>حصة كاملة (4/4)</option>
                      </select>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800 active:bg-slate-800 disabled:opacity-50 transition"
                  >
                    {submitting ? 'جاري الحفظ...' : 'حفظ الغرامة'}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow-lg whitespace-nowrap">
          {toast}
        </div>
      )}
    </div>
  );
}
