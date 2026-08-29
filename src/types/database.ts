// Tipos TypeScript que reflejan el esquema de Supabase (ver supabase_setup.sql).
// Se mantienen manualmente sincronizados con la base de datos.

export type UserRole = "admin" | "staff";

export type FlightType = "REGULAR" | "ESPECIAL" | "UBICACION" | "CHARTER";

export type FlightStatus =
  | "planned"
  | "boarding"
  | "in_progress"
  | "completed"
  | "cancelled";

export type CrewRole = "PIC" | "SIC" | "TCP" | "SP" | "DH" | "EXTRATRIP";

export interface Profile {
  id: string;
  full_name: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Aircraft {
  id: string;
  registration: string;
  designator: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OperationType {
  id: string;
  name: string;
  description: string | null;
  active: boolean;
  created_at: string;
}

export interface Flight {
  id: string;
  aircraft_id: string;
  flight_number: string;
  origin: string;
  destination: string;
  scheduled_departure_at: string;
  scheduled_arrival_at: string;
  boarding_scheduled_at: string;
  flight_type: FlightType;
  operation_type_id: string | null;
  estimated_passengers: number | null;
  status: FlightStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface FlightOperation {
  id: string;
  flight_id: string;
  actual_boarding_at: string | null;
  off_blocks_at: string | null;
  takeoff_at: string | null;
  landing_at: string | null;
  on_blocks_at: string | null;
  arrival_fuel_kg: number | null;
  required_fuel_kg: number | null;
  total_fuel_kg: number | null;
  extra_trip: boolean;
  extra_information: string | null;
  notes: string | null;
  updated_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface CrewMember {
  id: string;
  full_name: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FlightCrewAssignment {
  id: string;
  flight_id: string;
  crew_member_id: string;
  crew_role: CrewRole;
  created_at: string;
}

export interface CrewRotation {
  id: string;
  name: string;
  color: string;
  created_at: string;
  updated_at: string;
}

export interface CrewRotationFlight {
  id: string;
  crew_rotation_id: string;
  flight_id: string;
  sequence_order: number;
}

export interface AircraftOperation {
  id: string;
  aircraft_id: string;
  operation_type_id: string;
  start_at: string;
  end_at: string;
  location: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

// Estructura mínima requerida por el cliente supabase-js (Database generic).
// No se listan todas las columnas de Insert/Update por brevedad; se usa Partial
// donde es razonable dado que la mayoría de columnas tienen default en la BD.
export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile;
        Insert: Partial<Profile> & { id: string };
        Update: Partial<Profile>;
      };
      aircraft: {
        Row: Aircraft;
        Insert: Partial<Aircraft> & { registration: string };
        Update: Partial<Aircraft>;
      };
      operation_types: {
        Row: OperationType;
        Insert: Partial<OperationType> & { name: string };
        Update: Partial<OperationType>;
      };
      flights: {
        Row: Flight;
        Insert: Partial<Flight> & {
          aircraft_id: string;
          flight_number: string;
          origin: string;
          destination: string;
          scheduled_departure_at: string;
          scheduled_arrival_at: string;
        };
        Update: Partial<Flight>;
      };
      flight_operations: {
        Row: FlightOperation;
        Insert: Partial<FlightOperation> & { flight_id: string };
        Update: Partial<FlightOperation>;
      };
      crew_members: {
        Row: CrewMember;
        Insert: Partial<CrewMember> & { full_name: string };
        Update: Partial<CrewMember>;
      };
      flight_crew_assignments: {
        Row: FlightCrewAssignment;
        Insert: Partial<FlightCrewAssignment> & {
          flight_id: string;
          crew_member_id: string;
          crew_role: CrewRole;
        };
        Update: Partial<FlightCrewAssignment>;
      };
      crew_rotations: {
        Row: CrewRotation;
        Insert: Partial<CrewRotation> & { name: string; color: string };
        Update: Partial<CrewRotation>;
      };
      crew_rotation_flights: {
        Row: CrewRotationFlight;
        Insert: Partial<CrewRotationFlight> & {
          crew_rotation_id: string;
          flight_id: string;
          sequence_order: number;
        };
        Update: Partial<CrewRotationFlight>;
      };
      aircraft_operations: {
        Row: AircraftOperation;
        Insert: Partial<AircraftOperation> & {
          aircraft_id: string;
          operation_type_id: string;
          start_at: string;
          end_at: string;
        };
        Update: Partial<AircraftOperation>;
      };
    };
  };
}
