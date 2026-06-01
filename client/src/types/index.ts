export interface User {
  id: number;
  username: string;
  email: string;
  role: 'user' | 'admin';
  created_at: string;
}

export interface Event {
  id: number;
  title: string;
  description: string | null;
  location: string;
  date: string;
  image_url: string | null;
  status?: string;
  created_by: number;
  creator_name?: string;
  created_at: string;
  updated_at: string;
  booking_count?: number;
}

export interface TimeSlot {
  id: number;
  event_id: number;
  start_time: string;
  end_time: string;
  capacity: number;
  remaining?: number;
  created_at: string;
}

export interface Booking {
  id: number;
  user_id: number;
  time_slot_id: number;
  status: 'confirmed' | 'cancelled';
  created_at: string;
  event_title?: string;
  event_date?: string;
  event_location?: string;
  username?: string;
  email?: string;
  start_time?: string;
  end_time?: string;
}
