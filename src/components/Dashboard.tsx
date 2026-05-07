import { useState, useEffect, FormEvent } from 'react';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { 
  collection, 
  query, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  updateDoc, 
  serverTimestamp,
  where,
  getDoc
} from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Truck, 
  Plus, 
  Trash2, 
  LogOut, 
  MapPin, 
  Navigation, 
  Package, 
  Clock,
  User as UserIcon,
  ChevronRight,
  LayoutDashboard,
  BarChart3,
  PieChart as PieChartIcon,
  Activity
} from 'lucide-react';
import Map from './Map';
import { format } from 'date-fns';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip,
  Legend
} from 'recharts';

interface Cargo {
  id: string;
  title: string;
  status: 'loaded' | 'in_transit' | 'delivered';
  currentLat: number;
  currentLng: number;
  eta: string;
  dispatcherId: string;
  createdAt: any;
}

interface UserProfile {
  name: string;
  role: 'dispatcher' | 'driver';
  phone: string;
}

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'cargo' | 'stats'>('dashboard');
  const [cargoList, setCargoList] = useState<Cargo[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedCargo, setSelectedCargo] = useState<Cargo | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [newCargo, setNewCargo] = useState({
    title: '',
    lat: 41.2995,
    lng: 69.2401
  });

  useEffect(() => {
    const fetchProfile = async () => {
      if (!auth.currentUser) return;
      try {
        const snap = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchProfile();
  }, []);

  useEffect(() => {
    if (!auth.currentUser) return;

    const q = query(collection(db, 'cargo'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Cargo));
      setCargoList(list);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'cargo');
    });

    return () => unsubscribe();
  }, []);

  const handleAddCargo = async (e: FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    try {
      await addDoc(collection(db, 'cargo'), {
        title: newCargo.title,
        status: 'loaded',
        currentLat: Number(newCargo.lat),
        currentLng: Number(newCargo.lng),
        eta: calculateETA(Number(newCargo.lat), Number(newCargo.lng)),
        dispatcherId: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });
      setNewCargo({ title: '', lat: 41.2995, lng: 69.2401 });
      setShowForm(false);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'cargo');
    }
  };

  const handleDeleteCargo = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'cargo', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cargo/${id}`);
    }
  };

  const handleUpdateStatus = async (id: string, status: Cargo['status']) => {
    try {
      await updateDoc(doc(db, 'cargo', id), { 
        status,
        updatedAt: serverTimestamp() 
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cargo/${id}`);
    }
  };

  const calculateETA = (lat: number, lng: number) => {
    const destLat = 41.2995;
    const destLng = 69.2401;
    const distance = Math.sqrt(Math.pow(lat - destLat, 2) + Math.pow(lng - destLng, 2));
    const hours = (distance * 100) / 40; 
    const minutes = Math.round(hours * 60);
    
    if (minutes < 5) return 'Yaqin qoldi';
    if (minutes < 60) return `${minutes} min`;
    return `${Math.floor(minutes / 60)} soat ${minutes % 60} min`;
  };

  const handleUpdateLocation = async (id: string) => {
    const cargo = cargoList.find(c => c.id === id);
    if (!cargo) return;
    
    const newLat = cargo.currentLat + (Math.random() - 0.5) * 0.01;
    const newLng = cargo.currentLng + (Math.random() - 0.5) * 0.01;

    try {
      await updateDoc(doc(db, 'cargo', id), {
        currentLat: newLat,
        currentLng: newLng,
        eta: calculateETA(newLat, newLng),
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `cargo/${id}`);
    }
  };

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
        <Truck className="w-12 h-12 text-blue-600" />
      </motion.div>
    </div>
  );

  const statsData = [
    { name: 'Yuklandi', value: cargoList.filter(c => c.status === 'loaded').length, color: '#3b82f6' },
    { name: 'Yoʻlda', value: cargoList.filter(c => c.status === 'in_transit').length, color: '#eab308' },
    { name: 'Yetkazildi', value: cargoList.filter(c => c.status === 'delivered').length, color: '#22c55e' },
  ];

  const barData = statsData.map(s => ({ name: s.name, count: s.value }));

  const filteredCargo = cargoList.filter(cargo => 
    cargo.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col md:flex-row">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex w-20 lg:w-64 bg-slate-900 text-slate-400 flex-col sticky top-0 h-screen">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-blue-900/20">
            <Truck size={24} />
          </div>
          <span className="font-bold text-xl text-white tracking-tight hidden lg:block italic">Cargo-Track</span>
        </div>

        <nav className="flex-1 px-4 py-8 space-y-2 text-sm">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 p-3 rounded-xl lg:px-4 transition-all ${activeTab === 'dashboard' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'hover:bg-white/5'}`}
          >
            <LayoutDashboard size={22} />
            <span className="font-medium hidden lg:block">Asosiy panel</span>
          </button>
          <button 
            onClick={() => setActiveTab('cargo')}
            className={`w-full flex items-center gap-3 p-3 rounded-xl lg:px-4 transition-all ${activeTab === 'cargo' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'hover:bg-white/5'}`}
          >
            <Package size={22} />
            <span className="font-medium hidden lg:block">Yuklar roʻyxati</span>
          </button>
          <button 
            onClick={() => setActiveTab('stats')}
            className={`w-full flex items-center gap-3 p-3 rounded-xl lg:px-4 transition-all ${activeTab === 'stats' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/40' : 'hover:bg-white/5'}`}
          >
            <Activity size={22} />
            <span className="font-medium hidden lg:block">Statistika</span>
          </button>
        </nav>

        <div className="p-4 mt-auto border-t border-white/10">
          <div className="flex items-center gap-3 p-2 rounded-xl mb-4 lg:bg-white/5">
            <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
              <UserIcon size={16} />
            </div>
            <div className="hidden lg:block overflow-hidden">
              <p className="text-sm font-bold text-white truncate">{profile?.name}</p>
              <p className="text-[10px] uppercase tracking-wider opacity-60">{profile?.role}</p>
            </div>
          </div>
          <button 
            onClick={() => auth.signOut()}
            className="w-full flex items-center gap-3 p-3 text-red-400 hover:bg-red-400/10 rounded-xl transition-colors lg:px-4"
          >
            <LogOut size={22} />
            <span className="font-medium hidden lg:block">Chiqish</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-y-auto">
        {/* Header - Mobile */}
        <header className="md:hidden bg-white border-b border-slate-200 p-4 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <Truck size={20} className="text-blue-600" />
            <span className="font-bold italic">Cargo-Track</span>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setActiveTab('dashboard')} 
              className={`p-2 rounded-lg ${activeTab === 'dashboard' ? 'bg-blue-50 text-blue-600' : 'text-slate-400'}`}
            >
              <LayoutDashboard size={20} />
            </button>
            <button 
              onClick={() => setActiveTab('cargo')} 
              className={`p-2 rounded-lg ${activeTab === 'cargo' ? 'bg-blue-50 text-blue-600' : 'text-slate-400'}`}
            >
              <Package size={20} />
            </button>
            <button 
              onClick={() => setActiveTab('stats')} 
              className={`p-2 rounded-lg ${activeTab === 'stats' ? 'bg-blue-50 text-blue-600' : 'text-slate-400'}`}
            >
              <Activity size={20} />
            </button>
            <button onClick={() => auth.signOut()} className="p-2 text-slate-400"><LogOut size={20} /></button>
          </div>
        </header>

        <main className="p-4 md:p-8 space-y-8 max-w-screen-2xl mx-auto w-full">
          {activeTab === 'dashboard' && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
              <section>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                  <div>
                    <p className="text-slate-500 text-sm font-medium">Asosiy panel</p>
                    <h1 className="text-3xl font-black text-slate-900 tracking-tight">Xush kelibsiz, {profile?.name}</h1>
                  </div>
                  {profile?.role === 'dispatcher' && (
                    <button 
                      onClick={() => setShowForm(true)}
                      className="px-6 py-3 bg-blue-600 text-white font-bold rounded-2xl shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all flex items-center justify-center gap-2"
                    >
                      <Plus size={20} />
                      Yangi yuk
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {statsData.map((stat, i) => (
                    <div key={stat.name} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                      <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">{stat.name}</p>
                      <p className="text-4xl font-black text-slate-800">{stat.value}</p>
                      <div className="mt-4 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full transition-all duration-1000" style={{ backgroundColor: stat.color, width: `${(stat.value / (cargoList.length || 1)) * 100}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-8 bg-white p-3 rounded-[2rem] border border-slate-100 shadow-md relative overflow-hidden h-[500px] ring-8 ring-white">
                  <Map 
                    points={cargoList.map(c => ({ id: c.id, lat: c.currentLat, lng: c.currentLng, title: c.title, status: c.status }))} 
                    center={selectedCargo ? [selectedCargo.currentLat, selectedCargo.currentLng] : [41.2995, 69.2401]}
                  />
                  {selectedCargo && (
                    <div className="absolute bottom-6 left-6 right-6 z-[1000] bg-white/90 backdrop-blur-xl border border-white/50 p-4 rounded-2xl shadow-2xl flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Active Tracking</p>
                        <h4 className="font-bold text-slate-800">{selectedCargo.title}</h4>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-bold text-slate-400 uppercase">ETA</p>
                        <p className="font-black text-blue-600 text-xl">{selectedCargo.eta}</p>
                      </div>
                    </div>
                  )}
                </div>
                <div className="lg:col-span-4 bg-white rounded-[2rem] border border-slate-100 shadow-sm flex flex-col h-[500px] overflow-hidden">
                  <div className="p-6 border-b border-slate-50 font-black text-slate-800 uppercase text-sm">Oxirgi harakatlar</div>
                  <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {cargoList.slice(0, 10).map(cargo => (
                      <div key={cargo.id} onClick={() => setSelectedCargo(cargo)} className={`p-4 rounded-2xl cursor-pointer border ${selectedCargo?.id === cargo.id ? 'bg-blue-600 text-white' : 'bg-slate-50 text-slate-700'}`}>
                        <p className="font-bold text-xs truncate">{cargo.title}</p>
                        <p className="text-[10px] opacity-60 font-mono tracking-tighter mt-1 capitalize">{cargo.status.replace('_', ' ')}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'cargo' && (
            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h1 className="text-2xl font-black text-slate-900">Barcha Yuklar</h1>
                <div className="w-full md:w-72 relative">
                  <input 
                    type="text" 
                    placeholder="Qidiruv..." 
                    className="w-full pl-4 pr-10 py-2.5 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50/50 text-slate-500 text-[10px] font-black uppercase tracking-wider">
                    <tr>
                      <th className="px-6 py-4">Yuk nomi</th>
                      <th className="px-6 py-4">Holat</th>
                      <th className="px-6 py-4">Koordinata</th>
                      <th className="px-6 py-4">Dispetcher</th>
                      <th className="px-6 py-4">ETA</th>
                      <th className="px-6 py-4 text-right">Amallar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {filteredCargo.map(cargo => (
                      <tr key={cargo.id} className="hover:bg-slate-50/50 transition-colors group">
                        <td className="px-6 py-4 font-bold text-slate-800">{cargo.title}</td>
                        <td className="px-6 py-4">
                          <span className={`text-[9px] font-black px-2 py-1 rounded-full uppercase ${
                            cargo.status === 'delivered' ? 'bg-green-100 text-green-700' :
                            cargo.status === 'in_transit' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-blue-100 text-blue-700'
                          }`}>
                            {cargo.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs font-mono text-slate-500">
                          {cargo.currentLat.toFixed(4)}, {cargo.currentLng.toFixed(4)}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-500">ID: ...{cargo.dispatcherId.slice(-4)}</td>
                        <td className="px-6 py-4 font-black text-blue-600 text-xs">{cargo.eta}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            {profile?.role === 'driver' && (
                              <button onClick={() => handleUpdateLocation(cargo.id)} className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200"><MapPin size={14} /></button>
                            )}
                            {profile?.role === 'dispatcher' && (
                              <button onClick={() => handleDeleteCargo(cargo.id)} className="p-2 bg-red-50 text-red-500 rounded-lg hover:bg-red-100"><Trash2 size={14} /></button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredCargo.length === 0 && (
                  <div className="p-12 text-center text-slate-400 font-medium italic">Hech qanday maʻlumot topilmadi.</div>
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'stats' && (
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="space-y-8 pb-12">
               <h1 className="text-2xl font-black text-slate-900 border-b border-slate-100 pb-4">Tizim Statistikalari</h1>
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-lg">
                    <h3 className="font-bold text-slate-800 mb-8 flex items-center gap-2 uppercase tracking-tight">
                      <PieChartIcon size={20} className="text-blue-500" />
                      Yuklar holati taqsimoti
                    </h3>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie 
                            data={statsData} 
                            innerRadius={100} 
                            outerRadius={130} 
                            paddingAngle={8} 
                            dataKey="value"
                            stroke="none"
                          >
                            {statsData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 50px rgba(0,0,0,0.1)' }} />
                          <Legend verticalAlign="bottom" iconType="circle" />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-8 grid grid-cols-3 gap-4 text-center">
                       {statsData.map(s => (
                         <div key={s.name}>
                           <p className="text-sm font-black text-slate-800">{s.value}</p>
                           <p className="text-[10px] text-slate-400 uppercase font-bold">{s.name}</p>
                         </div>
                       ))}
                    </div>
                  </div>

                  <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-lg">
                    <h3 className="font-bold text-slate-800 mb-8 flex items-center gap-2 uppercase tracking-tight">
                      <BarChart3 size={20} className="text-blue-500" />
                      Haftalik transport faolligi
                    </h3>
                    <div className="h-80">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={barData}>
                          <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700 }} dy={10} />
                          <YAxis hide />
                          <Tooltip cursor={{ fill: '#f1f5f9' }} contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 50px rgba(0,0,0,0.1)' }} />
                          <Bar dataKey="count" radius={[15, 15, 0, 0]} barSize={40}>
                            {barData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={statsData[index].color} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <p className="mt-8 text-xs text-center text-slate-400 font-medium italic">
                      Ushbu diagramma tizimdagi jami yuklarning real vaqtdagi holatiga asoslangan.
                    </p>
                  </div>
               </div>
            </motion.div>
          )}
        </main>
      </div>

      {/* Modal Form */}
      <AnimatePresence>
        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              onClick={() => setShowForm(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md relative z-10"
            >
              <h2 className="text-xl font-bold mb-6">Yangi yuk qoʻshish</h2>
              <form onSubmit={handleAddCargo} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-slate-700">Yuk nomi</label>
                  <input 
                    type="text" 
                    required 
                    placeholder="Masalan: Qurilish mollari"
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                    value={newCargo.title}
                    onChange={e => setNewCargo({ ...newCargo, title: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">Latitude</label>
                    <input 
                      type="number" step="any" required 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                      value={newCargo.lat}
                      onChange={e => setNewCargo({ ...newCargo, lat: Number(e.target.value) })}
                    />
                  </div>
                   <div className="space-y-1">
                    <label className="text-sm font-medium text-slate-700">Longitude</label>
                    <input 
                      type="number" step="any" required 
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                      value={newCargo.lng}
                      onChange={e => setNewCargo({ ...newCargo, lng: Number(e.target.value) })}
                    />
                  </div>
                </div>
                <div className="text-xs text-slate-400 bg-slate-50 p-2 rounded-lg">
                  Uyali aloqa operatori yoki GPS orqali koordinatalar avtomatik aniqlanishi mumkin.
                </div>
                <button 
                  type="submit" 
                  className="w-full py-3 bg-blue-600 text-white font-bold rounded-xl mt-4 shadow-lg shadow-blue-200"
                >
                  Qoʻshish
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
