import type { VehicleType } from "./fare";

export const CUSTOMER = { name: "Chiamaka Okafor", firstName: "Chiamaka", wallet: 18450, rating: 4.9, state: "Lagos" };
export const DRIVER = { name: "Emeka Nwosu", firstName: "Emeka", vehicle: "Toyota Corolla · LSD 482 KJ", type: "car" as VehicleType, rating: 4.92, trips: 1284 };
export const OWNER = { name: "Adaeze Fleet Ltd", firstName: "Adaeze" };

export interface Trip {
  id: string;
  from: string;
  to: string;
  date: string;
  type: VehicleType;
  fare: number;
  status: "completed" | "cancelled" | "ongoing";
  payment: "Cash" | "Card" | "Transfer";
  driver: string;
}

export const CUSTOMER_TRIPS: Trip[] = [
  { id: "DZ-10482", from: "Yaba", to: "Victoria Island", date: "Today, 8:12 AM", type: "car", fare: 3650, status: "completed", payment: "Card", driver: "Emeka N." },
  { id: "DZ-10391", from: "Ikeja City Mall", to: "Surulere", date: "Yesterday, 6:40 PM", type: "keke", fare: 1450, status: "completed", payment: "Cash", driver: "Musa A." },
  { id: "DZ-10277", from: "Lekki Phase 1", to: "Ajah", date: "Mon, 2:05 PM", type: "bike", fare: 1100, status: "completed", payment: "Transfer", driver: "Tunde B." },
  { id: "DZ-10163", from: "Surulere", to: "MMIA Airport", date: "Sat, 5:30 AM", type: "car", fare: 5200, status: "cancelled", payment: "Card", driver: "—" },
  { id: "DZ-10044", from: "Victoria Island", to: "Yaba", date: "Fri, 7:15 PM", type: "car", fare: 3400, status: "completed", payment: "Cash", driver: "Ifeanyi O." },
];

export interface RideRequest {
  id: string;
  rider: string;
  rating: number;
  from: string;
  to: string;
  distanceKm: number;
  fare: number;
  pickupMins: number;
  payment: "Cash" | "Card" | "Transfer";
}

export const DRIVER_REQUESTS: RideRequest[] = [
  { id: "RQ-1", rider: "Bolanle K.", rating: 4.8, from: "Allen Avenue, Ikeja", to: "Lekki Phase 1", distanceKm: 18.4, fare: 4750, pickupMins: 3, payment: "Card" },
  { id: "RQ-2", rider: "Ibrahim S.", rating: 4.6, from: "Ojota Bus Stop", to: "Ikeja City Mall", distanceKm: 6.2, fare: 2050, pickupMins: 6, payment: "Cash" },
  { id: "RQ-3", rider: "Ngozi E.", rating: 5.0, from: "Maryland Mall", to: "Yaba Tech", distanceKm: 9.8, fare: 2850, pickupMins: 8, payment: "Transfer" },
];

export const DRIVER_WEEK = [
  { day: "Mon", earnings: 18200 },
  { day: "Tue", earnings: 22400 },
  { day: "Wed", earnings: 15800 },
  { day: "Thu", earnings: 26100 },
  { day: "Fri", earnings: 31500 },
  { day: "Sat", earnings: 28900 },
  { day: "Sun", earnings: 12600 },
];

export interface FleetVehicle {
  id: string;
  name: string;
  plate: string;
  type: VehicleType;
  driver: string | null;
  status: "active" | "idle" | "maintenance";
  state: string;
  monthEarnings: number;
  trips: number;
}

export const FLEET: FleetVehicle[] = [
  { id: "V1", name: "Toyota Corolla 2019", plate: "LSD 482 KJ", type: "car", driver: "Emeka Nwosu", status: "active", state: "Lagos", monthEarnings: 412000, trips: 186 },
  { id: "V2", name: "TVS King Keke", plate: "ENU 213 AB", type: "keke", driver: "Chinedu Eze", status: "active", state: "Enugu", monthEarnings: 168500, trips: 312 },
  { id: "V3", name: "Bajaj Boxer 150", plate: "ABJ 771 XY", type: "bike", driver: "Sani Bello", status: "idle", state: "FCT (Abuja)", monthEarnings: 94200, trips: 241 },
  { id: "V4", name: "Honda Accord 2017", plate: "AKW 905 UY", type: "car", driver: "Aniekan Udo", status: "active", state: "Akwa Ibom", monthEarnings: 356800, trips: 148 },
  { id: "V5", name: "Piaggio Ape Keke", plate: "ABA 340 KL", type: "keke", driver: null, status: "maintenance", state: "Abia", monthEarnings: 61000, trips: 97 },
  { id: "V6", name: "Qlink Motorcycle", plate: "LSR 128 MN", type: "bike", driver: "Kunle Ade", status: "active", state: "Lagos", monthEarnings: 118900, trips: 288 },
];

export const OWNER_MONTHS = [
  { month: "Jun", revenue: 820000 },
  { month: "Jul", revenue: 910000 },
  { month: "Aug", revenue: 880000 },
  { month: "Sep", revenue: 1040000 },
  { month: "Oct", revenue: 1120000 },
  { month: "Nov", revenue: 1211400 },
];
