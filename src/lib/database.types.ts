export type UserRole = 'admin' | 'agent';
export type UserStatus = 'active' | 'suspended';
export type TrainStatus = 'active' | 'maintenance' | 'inactive';
export type RouteStatus = 'active' | 'cancelled';
export type TicketClass = 'economy' | 'business';
export type TicketStatus = 'valid' | 'used' | 'cancelled';
export type PaymentMethod = 'cash' | 'mobile_money' | 'card';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
}

export interface Train {
  id: string;
  name: string;
  number: string;
  capacity: number;
  status: TrainStatus;
  created_at: string;
}

export interface Route {
  id: string;
  train_id: string;
  departure: string;
  arrival: string;
  duration_minutes: number;
  price_economy: number;
  price_business: number;
  departure_time: string;
  status: RouteStatus;
  created_at: string;
}

export interface Ticket {
  id: string;
  route_id: string;
  client_name: string;
  client_phone: string;
  class: TicketClass;
  seat_number: string;
  price: number;
  qr_code: string;
  status: TicketStatus;
  travel_date: string;
  created_at: string;
}

export interface Sale {
  id: string;
  agent_id: string;
  ticket_id: string;
  amount: number;
  payment_method: PaymentMethod;
  created_at: string;
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, 'id' | 'created_at'>;
        Update: Partial<Omit<Profile, 'id' | 'created_at'>>;
      };
      trains: {
        Row: Train;
        Insert: Omit<Train, 'id' | 'created_at'>;
        Update: Partial<Omit<Train, 'id' | 'created_at'>>;
      };
      routes: {
        Row: Route;
        Insert: Omit<Route, 'id' | 'created_at'>;
        Update: Partial<Omit<Route, 'id' | 'created_at'>>;
      };
      tickets: {
        Row: Ticket;
        Insert: Omit<Ticket, 'id' | 'created_at'>;
        Update: Partial<Omit<Ticket, 'id' | 'created_at'>>;
      };
      sales: {
        Row: Sale;
        Insert: Omit<Sale, 'id' | 'created_at'>;
        Update: Partial<Omit<Sale, 'id' | 'created_at'>>;
      };
    };
  };
}
