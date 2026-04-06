import React, { useState, useEffect, useRef } from 'react';
import { useAppContext, Teacher, ClassInfo, Notice, Facility, Event, FloorData } from '@/context/AppContext';
import { supabase } from '@/lib/supabase';
import { 
  Megaphone, Users, Building2, Plus, Trash2, Edit2, 
  ArrowLeft, Eye, EyeOff, Save, X, GripVertical,
  LayoutDashboard, GraduationCap, Loader2, BookOpen, Search, LogOut, Calendar, Upload, Link as LinkIcon
} from 'lucide-react';
import { Reorder } from 'framer-motion';
import { Card, CardContent } from '@/app/components/ui/card';
import { Badge } from '@/app/components/ui/badge';
import { toast } from 'sonner';

interface DashboardProps {
  onNavigate: (view: string) => void;
}

type TabType = 'notices' | 'events' | 'teachers' | 'classes' | 'facilities' | 'floors';

export function Dashboard({ onNavigate }: DashboardProps) {
  const { 
    notices, events, teachers, classes, facilities, floors,
    saveNotice, deleteNotice,
    saveEvent, deleteEvent,
    saveTeacher, deleteTeacher, updateTeacherOrder,
    saveClass, deleteClass,
    saveFacility, deleteFacility,
    saveFloor, deleteFloor,
    seedAllData
  } = useAppContext();

  const [activeTab, setActiveTab] = useState<TabType>('notices');
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form States
  const [noticeForm, setNoticeForm] = useState<Partial<Notice>>({ title: '', content: '', date: '', priority: 'medium' });
  const [eventForm, setEventForm] = useState<Partial<Event>>({ title: '', description: '', image: '', date: '' });
  const [teacherForm, setTeacherForm] = useState<Partial<Teacher>>({ 
    name: '', phone: '', section: 'Senior', subject: '', role: '', is_form_teacher: false, form_teacher_of: '', image_url: '', email: '', department: '', floor: '' 
  });
  const [classForm, setClassForm] = useState<Partial<ClassInfo>>({ 
    name: '', room: '', section: '', version: '', teacher: '', teacher_number: '', floor_id: ''
  });
  const [facilityForm, setFacilityForm] = useState<Partial<Facility>>({ 
    name: '', floor: '', capacity: '', icon: 'BookOpen', description: '' 
  });
  const [floorForm, setFloorForm] = useState<Partial<FloorData>>({
    id: '', label: '', name: '', color: '#059669', purpose: '', total_rooms: 0, lifts: [], facilities: [], highlights: []
  });

  useEffect(() => {
    if (editingItem) {
      setIsPreviewMode(true);
      if (activeTab === 'notices') setNoticeForm({ ...editingItem });
      if (activeTab === 'events') setEventForm({ ...editingItem });
      if (activeTab === 'teachers') setTeacherForm({ ...editingItem });
      if (activeTab === 'classes') setClassForm({ ...editingItem });
      if (activeTab === 'facilities') setFacilityForm({ ...editingItem });
      if (activeTab === 'floors') setFloorForm({ ...editingItem });
    } else {
      resetForms();
    }
  }, [editingItem, activeTab]);

  const resetForms = () => {
    setNoticeForm({ title: '', content: '', date: '', priority: 'medium' });
    setEventForm({ title: '', description: '', image: '', date: '' });
    setTeacherForm({ name: '', phone: '', section: 'Senior', subject: '', role: '', is_form_teacher: false, form_teacher_of: '', image_url: '', email: '', department: '', floor: '' });
    setClassForm({ name: '', room: '', section: '', version: '', teacher: '', teacher_number: '', floor_id: '' });
    setFacilityForm({ name: '', floor: '', capacity: '', icon: 'BookOpen', description: '' });
    setFloorForm({ id: '', label: '', name: '', color: '#059669', purpose: '', total_rooms: 0, lifts: [], facilities: [], highlights: [] });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement> | React.DragEvent) => {
    let file = 'dataTransfer' in e ? e.dataTransfer.files[0] : e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setIsUploading(true);
    try {
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${file.name.split('.').pop()}`;
      const { error: uploadError } = await supabase.storage.from('assets').upload(`teachers/${fileName}`, file);
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('assets').getPublicUrl(`teachers/${fileName}`);
      setTeacherForm(prev => ({ ...prev, image_url: publicUrl }));
      toast.success('Photo uploaded!');
    } catch (error: any) {
      toast.error('Upload failed');
    } finally { setIsUploading(false); }
  };

  const handleSave = async () => {
    setIsProcessing(true);
    const label = activeTab === 'teachers' ? 'Teacher' : activeTab.slice(0, -1);
    try {
      if (activeTab === 'notices') await saveNotice({ ...noticeForm, id: editingItem?.id });
      else if (activeTab === 'events') await saveEvent({ ...eventForm, id: editingItem?.id });
      else if (activeTab === 'teachers') await saveTeacher({ ...teacherForm, id: editingItem?.id });
      else if (activeTab === 'classes') await saveClass({ ...classForm, id: editingItem?.id });
      else if (activeTab === 'facilities') await saveFacility({ ...facilityForm, id: editingItem?.id });
      else if (activeTab === 'floors') await saveFloor({ ...floorForm, id: editingItem?.id || floorForm.id });
      toast.success(`${label} saved!`);
      setEditingItem(null); setIsAdding(false); resetForms();
    } catch (error) {
      toast.error(`Failed to save ${label}`);
    } finally { setIsProcessing(false); }
  };

  const handleSeed = async () => {
    if (!window.confirm('Seed database with local data?')) return;
    setIsSeeding(true);
    try { await seedAllData(); toast.success('Seeded!'); }
    catch (error) { toast.error('Seed failed'); }
    finally { setIsSeeding(false); }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this item?')) return;
    setDeletingId(id);
    const label = activeTab === 'teachers' ? 'Teacher' : activeTab.slice(0, -1);
    try {
      if (activeTab === 'notices') await deleteNotice(id);
      else if (activeTab === 'events') await deleteEvent(id);
      else if (activeTab === 'teachers') await deleteTeacher(id);
      else if (activeTab === 'classes') await deleteClass(id);
      else if (activeTab === 'facilities') await deleteFacility(id);
      else if (activeTab === 'floors') await deleteFloor(id);
      toast.success('Deleted!');
    } catch (error) { toast.error('Delete failed'); }
    finally { setDeletingId(null); }
  };

  const handleReorder = async (reorderedSection: Teacher[], sectionName: string) => {
    let sectionIdx = 0;
    const finalOrder = teachers.map(t => {
      if ((t.section || 'Senior').toLowerCase() === sectionName.toLowerCase()) {
        return reorderedSection[sectionIdx++];
      }
      return t;
    });
    await updateTeacherOrder(finalOrder);
  };

  const getInitials = (name: string) => {
    const parts = (name || '').split(' ').filter(part => part.length > 0);
    if (parts.length >= 2) return parts[0][0] + parts[parts.length - 1][0];
    return parts[0]?.slice(0, 2).toUpperCase() || '??';
  };

  const query = searchQuery.toLowerCase();
  const filteredNotices = notices.filter(n => n.title.toLowerCase().includes(query));
  const filteredEvents = events.filter(e => e.title.toLowerCase().includes(query));
  const filteredTeachers = teachers.filter(t => t.name.toLowerCase().includes(query));
  const filteredClasses = classes.filter(c => (c.name || '').toLowerCase().includes(query) || (c.room || '').toLowerCase().includes(query));
  const filteredFacilities = facilities.filter(f => f.name.toLowerCase().includes(query));
  const filteredFloors = floors.filter(f => f.name.toLowerCase().includes(query));

  // Previews
  const NoticePreview = ({ item }: { item: any }) => (
    <Card className="bg-[#1a3a1d] border border-[#059669]/20 w-full animate-in fade-in zoom-in-95">
      <CardContent className="p-4">
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="text-sm font-medium text-[#e8f5e9] flex-1">{item.title || 'Notice Title'}</h3>
          <Badge className={`text-xs ${item.priority === 'high' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'} border-0`}>{item.priority}</Badge>
        </div>
        <p className="text-[10px] text-[#a0b5a3] mb-2">{item.date || 'No Date'}</p>
        <p className="text-[11px] text-[#a0b5a3] line-clamp-3 leading-relaxed">{item.content || 'Content...'}</p>
      </CardContent>
    </Card>
  );

  const TeacherPreview = ({ item }: { item: any }) => (
    <Card className="bg-[#1a3a1d]/40 border border-[#059669]/20 rounded-[1.5rem] overflow-hidden animate-in fade-in zoom-in-95">
      <CardContent className="p-5 flex items-start gap-4">
        <div className="w-14 h-14 rounded-xl bg-[#0d1f0f] border border-[#059669]/30 flex items-center justify-center text-[#059669] text-sm font-black flex-shrink-0">
          {item.image_url ? <img src={item.image_url} className="w-full h-full object-cover rounded-xl" /> : getInitials(item.name)}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-black text-white truncate uppercase tracking-tight">{item.name || 'Staff Name'}</h3>
          <p className="text-[10px] text-[#059669] font-bold uppercase tracking-wider mt-0.5">{item.subject || 'Subject'} \u2022 {item.section}</p>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="min-h-screen bg-[#0d1f0f] pb-12 font-sans">
      <header className="bg-[#1a2e1c] px-4 md:px-8 pt-10 pb-6 border-b border-[#059669]/30 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={() => supabase.auth.signOut()} className="w-10 h-10 rounded-xl bg-[#0d1f0f] border border-red-500/40 flex items-center justify-center text-red-500">
              <LogOut className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-xs font-black text-white uppercase tracking-[0.3em]">Admin <span className="text-[#059669]">Suite</span></h1>
              <p className="text-[9px] text-[#a0b5a3] uppercase font-bold tracking-widest mt-1">Management Control</p>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#fbbf24]/10 border border-[#fbbf24]/20 flex items-center justify-center">
            <LayoutDashboard className="w-5 h-5 text-[#fbbf24]" />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column */}
          <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-32">
            <div className="bg-[#1a2e1c] p-1.5 rounded-2xl flex flex-wrap gap-1 border border-[#059669]/20">
              {(['notices', 'events', 'teachers', 'classes', 'facilities', 'floors'] as const).map((tab) => (
                <button key={tab} onClick={() => { setActiveTab(tab); setEditingItem(null); setIsAdding(false); }}
                  className={`flex-1 min-w-[80px] py-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-[#059669] text-white' : 'text-[#a0b5a3]'}`}
                > {tab} </button>
              ))}
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#059669]" />
                <input type="text" placeholder={`Search ${activeTab}...`} value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[#1a2e1c] border border-[#059669]/20 rounded-2xl pl-11 pr-4 py-4 text-xs text-white focus:outline-none focus:border-[#fbbf24]"
                />
              </div>
              <button onClick={handleSeed} disabled={isSeeding} className="w-14 h-14 rounded-2xl bg-[#fbbf24]/10 border border-[#fbbf24]/30 flex items-center justify-center text-[#fbbf24]">
                {isSeeding ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
              </button>
            </div>

            {!isAdding && !editingItem && (
              <button onClick={() => { setIsAdding(true); setIsPreviewMode(true); }} className="w-full bg-[#059669]/10 border border-[#059669]/30 rounded-2xl p-6 flex items-center justify-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#059669] flex items-center justify-center text-[#0d1f0f]"> <Plus className="w-6 h-6" /> </div>
                <span className="text-sm font-black text-[#059669] uppercase tracking-widest">Add New {activeTab.slice(0, -1)}</span>
              </button>
            )}

            {(isAdding || editingItem) && isPreviewMode && (
              <div className="hidden lg:block p-6 bg-white/[0.02] rounded-3xl border border-dashed border-[#059669]/20">
                <p className="text-[10px] font-black text-[#059669] uppercase tracking-[0.3em] mb-4 text-center">Live Preview</p>
                {activeTab === 'notices' && <NoticePreview item={noticeForm} />}
                {activeTab === 'teachers' && <TeacherPreview item={teacherForm} />}
              </div>
            )}
          </div>

          {/* Right Column */}
          <div className="lg:col-span-8">
            {(isAdding || editingItem) ? (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-black text-[#fbbf24] uppercase tracking-[0.3em]"> {editingItem ? 'Edit' : 'Create'} {activeTab.slice(0, -1)} </h2>
                  <button onClick={() => setIsPreviewMode(!isPreviewMode)} className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${isPreviewMode ? 'bg-[#fbbf24] text-[#0d1f0f]' : 'bg-[#1a2e1c] text-[#a0b5a3] border border-[#059669]/20'}`}>
                    {isPreviewMode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />} Preview
                  </button>
                </div>

                <div className="bg-[#1a2e1c] border border-white/5 rounded-[2rem] p-6 space-y-4">
                  {activeTab === 'notices' && (
                    <>
                      <input placeholder="Title" value={noticeForm.title || ''} onChange={e => setNoticeForm({...noticeForm, title: e.target.value})} className="w-full bg-[#0d1f0f] border border-[#059669]/20 rounded-xl p-4 text-sm text-white" />
                      <input placeholder="Date (e.g. 2026-03-10)" value={noticeForm.date || ''} onChange={e => setNoticeForm({...noticeForm, date: e.target.value})} className="w-full bg-[#0d1f0f] border border-[#059669]/20 rounded-xl p-4 text-sm text-white" />
                      <textarea placeholder="Content" value={noticeForm.content || ''} onChange={e => setNoticeForm({...noticeForm, content: e.target.value})} className="w-full bg-[#0d1f0f] border border-[#059669]/20 rounded-xl p-4 text-sm text-white h-32" />
                      <select value={noticeForm.priority || 'medium'} onChange={e => setNoticeForm({...noticeForm, priority: e.target.value as any})} className="w-full bg-[#0d1f0f] border border-[#059669]/20 rounded-xl p-4 text-sm text-[#a0b5a3]">
                        <option value="low">Low Priority</option><option value="medium">Medium Priority</option><option value="high">High Priority</option>
                      </select>
                    </>
                  )}

                  {activeTab === 'teachers' && (
                    <>
                      <input placeholder="Full Name" value={teacherForm.name || ''} onChange={e => setTeacherForm({...teacherForm, name: e.target.value})} className="w-full bg-[#0d1f0f] border border-[#059669]/20 rounded-xl p-4 text-sm text-white" />
                      <input placeholder="Phone" value={teacherForm.phone || ''} onChange={e => setTeacherForm({...teacherForm, phone: e.target.value})} className="w-full bg-[#0d1f0f] border border-[#059669]/20 rounded-xl p-4 text-sm text-white" />
                      <div className="grid grid-cols-2 gap-4">
                        <select value={teacherForm.section || 'Senior'} onChange={e => setTeacherForm({...teacherForm, section: e.target.value})} className="w-full bg-[#0d1f0f] border border-[#059669]/20 rounded-xl p-4 text-sm text-[#a0b5a3]">
                          <option value="Junior">Junior</option><option value="Senior">Senior</option><option value="Admin">Admin</option>
                        </select>
                        <input placeholder="Subject" value={teacherForm.subject || ''} onChange={e => setTeacherForm({...teacherForm, subject: e.target.value})} className="w-full bg-[#0d1f0f] border border-[#059669]/20 rounded-xl p-4 text-sm text-white" />
                      </div>
                      <div className="space-y-2">
                        <input placeholder="Image URL" value={teacherForm.image_url || ''} onChange={e => setTeacherForm({...teacherForm, image_url: e.target.value})} className="w-full bg-[#0d1f0f] border border-[#059669]/20 rounded-xl p-4 text-sm text-white" />
                        <label className="w-full bg-[#059669]/10 border border-dashed border-[#059669]/40 rounded-xl p-3 flex items-center justify-center gap-2 cursor-pointer text-[10px] font-black text-[#059669] uppercase tracking-widest"> 
                          <Upload className="w-4 h-4" /> Upload Photo 
                          <input type="file" onChange={handleFileUpload} className="hidden" accept="image/*" />
                        </label>
                      </div>
                    </>
                  )}

                  <div className="flex gap-3 pt-4">
                    <button onClick={() => { setEditingItem(null); setIsAdding(false); resetForms(); }} className="flex-1 bg-white/5 text-[#a0b5a3] py-4 rounded-xl text-[10px] font-black uppercase tracking-widest">Cancel</button>
                    <button onClick={handleSave} disabled={isProcessing} className="flex-1 bg-[#fbbf24] text-[#0d1f0f] py-4 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2">
                      {isProcessing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />} Save
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-[10px] font-black text-[#059669] uppercase tracking-[0.3em]">Existing Records</h2>
                  <Badge className="bg-[#059669]/10 text-[#059669] border-0 text-[9px] font-black">{activeTab} Items</Badge>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(activeTab === 'notices' ? filteredNotices : activeTab === 'events' ? filteredEvents : activeTab === 'teachers' ? filteredTeachers : activeTab === 'classes' ? filteredClasses : activeTab === 'facilities' ? filteredFacilities : filteredFloors).map((item: any) => (
                    <div key={item.id} className="bg-[#1a2e1c] border border-white/5 rounded-2xl p-4 flex items-center justify-between group">
                      <div className="flex-1 min-w-0 pr-4">
                        <h3 className="text-xs font-black text-white uppercase tracking-tight truncate">{item.title || item.name}</h3>
                        <p className="text-[9px] text-[#a0b5a3] mt-1">{item.date || item.purpose || item.subject}</p>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => setEditingItem(item)} className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center text-[#a0b5a3] hover:text-[#fbbf24] transition-colors"><Edit2 className="w-3.5 h-3.5" /></button>
                        <button onClick={() => handleDelete(item.id)} className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center text-red-400 hover:bg-red-500/20 transition-colors"> <Trash2 className="w-3.5 h-3.5" /> </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
