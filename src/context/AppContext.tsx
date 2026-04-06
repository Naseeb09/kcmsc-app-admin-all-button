import { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface Event {
  id: string;
  title: string;
  description: string;
  image: string;
  date: string;
}

export interface Notice {
  id: string;
  title: string;
  content: string;
  date: string; // Added date field
  priority: 'high' | 'medium' | 'low';
  created_at?: string;
}

export interface Teacher {
  id?: string;
  name: string;
  phone: string;
  section: string;
  subject: string;
  role: string;
  is_form_teacher: boolean;
  form_teacher_of: string;
  image_url: string;
  email: string;
  department: string;
  floor: string;
  order_index: number;
}

export interface Facility {
  id?: string;
  name: string;
  description: string;
  floor: string;
  capacity: string;
  icon: string;
}

export interface SchoolInfo {
  id?: string;
  name: string;
  established: string;
  about: string;
  motto: string;
  mission: string;
  vision: string;
  values: string[];
  grades: string;
  total_students: string;
  student_teacher_ratio: string;
  accreditation: string;
}

export interface ContactInfo {
  id?: string;
  address: string;
  phone: string;
  email: string;
  office_hours: string;
  emergency_contact: string;
  socials: {
    facebook: string;
    youtube: string;
  };
}

export interface ClassInfo {
  id?: string;
  room: string;
  name: string;
  section: string;
  version: string;
  teacher: string;
  teacher_number: string;
  floor_id?: string;
}

export interface FloorData {
  id: string;
  label: string;
  name: string;
  color: string;
  total_rooms: number;
  lifts: string[];
  facilities: string[];
  classes?: ClassInfo[];
  purpose: string;
  highlights?: string[];
}

interface AppContextType {
  events: Event[];
  notices: Notice[];
  floors: FloorData[];
  teachers: Teacher[];
  classes: ClassInfo[];
  facilities: Facility[];
  schoolInfo: SchoolInfo | null;
  contactInfo: ContactInfo | null;
  isAdmin: boolean;
  setIsAdmin: (isAdmin: boolean) => void;
  saveNotice: (notice: Partial<Notice>) => Promise<void>;
  deleteNotice: (id: string) => Promise<void>;
  saveEvent: (event: Partial<Event>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  saveTeacher: (member: Partial<Teacher>) => Promise<void>;
  updateTeacherOrder: (teachers: Teacher[]) => Promise<void>;
  deleteTeacher: (id: string) => Promise<void>;
  saveClass: (classData: Partial<ClassInfo>) => Promise<void>;
  deleteClass: (id: string) => Promise<void>;
  saveFacility: (facility: Partial<Facility>) => Promise<void>;
  deleteFacility: (id: string) => Promise<void>;
  saveFloor: (floor: Partial<FloorData>) => Promise<void>;
  deleteFloor: (id: string) => Promise<void>;
  saveSchoolInfo: (info: SchoolInfo) => Promise<void>;
  saveContactInfo: (info: ContactInfo) => Promise<void>;
  fetchInitialData: () => Promise<void>;
  seedAllData: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [events, setEvents] = useState<Event[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [floors, setFloors] = useState<FloorData[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<ClassInfo[]>([]);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);
  const [contactInfo, setContactInfo] = useState<ContactInfo | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetchInitialData();
    const channels = setupSubscriptions();
    return () => {
      channels.forEach(channel => supabase.removeChannel(channel));
    };
  }, []);

  const fetchInitialData = async () => {
    try {
      const { data: flData } = await supabase.from('floors').select('*').order('label');
      const { data: eData } = await supabase.from('events').select('*').order('created_at', { ascending: false });
      const { data: nData } = await supabase.from('notices').select('*').order('created_at', { ascending: false });

      if ((!flData || flData.length === 0) && (!eData || eData.length === 0) && (!nData || nData.length === 0)) {
        console.log('Database empty, seeding...');
        await seedAllData();
        return;
      }

      if (eData) setEvents(eData);
      if (nData) setNotices(nData);

      const { data: tData } = await supabase.from('teachers').select('*').order('order_index', { ascending: true });
      if (tData) setTeachers(tData);

      const { data: cData } = await supabase.from('classes').select('*').order('room');
      const classesList = cData || [];
      setClasses(classesList);

      const { data: fData } = await supabase.from('facilities').select('*').order('name');
      if (fData) setFacilities(fData);

      if (flData) {
        const floorsWithClasses = flData.map(floor => ({
          ...floor,
          classes: classesList.filter(c => c.floor_id === floor.id)
        }));
        setFloors(floorsWithClasses);
      }

      const { data: sData } = await supabase.from('school_info').select('*').maybeSingle();
      if (sData) setSchoolInfo(sData);

      const { data: coData } = await supabase.from('contact_info').select('*').maybeSingle();
      if (coData) setContactInfo(coData);
    } catch (error) {
      console.error('FETCH_INITIAL_DATA_ERROR:', error);
    }
  };

  const setupSubscriptions = () => {
    return ['notices', 'events', 'teachers', 'classes', 'facilities', 'floors', 'school_info', 'contact_info'].map(table => 
      supabase.channel(`${table}-changes`)
        .on('postgres_changes', { event: '*', table, schema: 'public' }, () => { fetchInitialData(); })
        .subscribe()
    );
  };

  const saveNotice = async (notice: Partial<Notice>) => {
    const { error } = await supabase.from('notices').upsert(notice);
    if (error) throw error;
  };

  const deleteNotice = async (id: string) => {
    const { error } = await supabase.from('notices').delete().eq('id', id);
    if (error) throw error;
  };

  const saveEvent = async (event: Partial<Event>) => {
    const { error } = await supabase.from('events').upsert(event);
    if (error) throw error;
  };

  const deleteEvent = async (id: string) => {
    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) throw error;
  };

  const saveTeacher = async (member: Partial<Teacher>) => {
    if (!member.id) member.order_index = teachers.length;
    const { error } = await supabase.from('teachers').upsert(member);
    if (error) throw error;
  };

  const updateTeacherOrder = async (newOrder: Teacher[]) => {
    const updatedTeachers = newOrder.map((t, index) => ({ ...t, order_index: index }));
    const { error } = await supabase.from('teachers').upsert(updatedTeachers);
    if (error) throw error;
  };

  const deleteTeacher = async (id: string) => {
    const { error } = await supabase.from('teachers').delete().eq('id', id);
    if (error) throw error;
  };

  const saveClass = async (classData: Partial<ClassInfo>) => {
    const { error } = await supabase.from('classes').upsert(classData);
    if (error) throw error;
  };

  const deleteClass = async (id: string) => {
    const { error } = await supabase.from('classes').delete().eq('id', id);
    if (error) throw error;
  };

  const saveFacility = async (facility: Partial<Facility>) => {
    const { error } = await supabase.from('facilities').upsert(facility);
    if (error) throw error;
  };

  const deleteFacility = async (id: string) => {
    const { error } = await supabase.from('facilities').delete().eq('id', id);
    if (error) throw error;
  };

  const saveFloor = async (floor: Partial<FloorData>) => {
    const { error } = await supabase.from('floors').upsert(floor);
    if (error) throw error;
  };

  const deleteFloor = async (id: string) => {
    const { error } = await supabase.from('floors').delete().eq('id', id);
    if (error) throw error;
  };

  const saveSchoolInfo = async (info: SchoolInfo) => {
    const { error } = await supabase.from('school_info').upsert({ ...info, id: 'singleton' });
    if (error) throw error;
  };

  const saveContactInfo = async (info: ContactInfo) => {
    const { error } = await supabase.from('contact_info').upsert({ ...info, id: 'singleton' });
    if (error) throw error;
  };

  const seedAllData = async () => {
    try {
      const { campusData } = await import('../data/campusData');
      for (const floor of campusData) {
        const { classes: floorClasses, ...floorMeta } = floor;
        await saveFloor({
          id: floorMeta.id,
          label: floorMeta.label,
          name: floorMeta.name,
          color: floorMeta.color,
          purpose: floorMeta.purpose,
          total_rooms: floorMeta.totalRooms,
          lifts: floorMeta.lifts,
          facilities: floorMeta.facilities,
          highlights: floorMeta.highlights || []
        } as any);
        for (const cls of floorClasses) {
          await saveClass({ 
            name: cls.name, room: cls.room, section: cls.section, 
            version: cls.version, teacher: cls.teacher, 
            teacher_number: cls.teacherNumber, floor_id: floorMeta.id 
          });
        }
      }

      const { defaultEvents, defaultNotices, schoolInfo: sInfo, contactInfo: cInfo } = await import('../data/announcements');
      for (const event of defaultEvents) {
        const { id, ...eventData } = event;
        await saveEvent(eventData);
      }
      for (const notice of defaultNotices) {
        const { id, ...noticeData } = notice;
        await saveNotice(noticeData);
      }

      await saveSchoolInfo({
        name: sInfo.name, established: sInfo.established, about: sInfo.about, motto: sInfo.motto,
        mission: sInfo.mission, vision: sInfo.vision, values: sInfo.values, grades: sInfo.grades,
        total_students: sInfo.totalStudents, student_teacher_ratio: sInfo.studentTeacherRatio, accreditation: sInfo.accreditation
      } as any);

      await saveContactInfo({
        address: cInfo.address, phone: cInfo.phone, email: cInfo.email, office_hours: cInfo.officeHours,
        emergency_contact: cInfo.emergencyContact, socials: cInfo.socials
      } as any);

      const teachersToSeed: Partial<Teacher>[] = [];
      const seenTeachers = new Set();
      for (const floor of campusData) {
        for (const cls of floor.classes) {
          if (cls.teacher && cls.teacher !== 'N/A' && !seenTeachers.has(cls.teacher)) {
            seenTeachers.add(cls.teacher);
            teachersToSeed.push({
              name: cls.teacher, phone: cls.teacherNumber === 'N/A' ? '' : cls.teacherNumber,
              is_form_teacher: true, form_teacher_of: `${cls.name} ${cls.section}`,
              section: parseInt(floor.label) >= 6 ? 'Senior' : 'Junior',
              subject: 'Class Teacher', role: 'Teacher', floor: floor.name
            });
          }
        }
      }
      for (const teacher of teachersToSeed) { await saveTeacher(teacher); }

      await fetchInitialData();
    } catch (error) {
      console.error('SEED_DATA_ERROR:', error);
      throw error;
    }
  };

  return (
    <AppContext.Provider value={{ 
      events, notices, floors, teachers, classes, facilities, schoolInfo, contactInfo, isAdmin, setIsAdmin,
      saveNotice, deleteNotice, saveEvent, deleteEvent,
      saveTeacher, updateTeacherOrder, deleteTeacher, 
      saveClass, deleteClass,
      saveFacility, deleteFacility,
      saveFloor, deleteFloor,
      saveSchoolInfo, saveContactInfo,
      fetchInitialData, seedAllData
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) throw new Error('useAppContext must be used within an AppProvider');
  return context;
}
