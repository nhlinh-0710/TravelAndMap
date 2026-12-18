export interface UserProfile {
  id: number;
  phone_number: string;
  name: string;
  email: string;
  address: string;
  age: number;
  gender: 'Male' | 'Female';
  hobbies: string;
  bio: string;
  avatar_url?: string;
}

export interface Destination {
  id: number;
  country: string;
  city: string;
  location_name: string;
  address: string;
  category: 'Culture' | 'Food' | 'Nature' | 'Adventure';
  description: string;
  price_vnd: number;
  rating: number;
  people_going: number;
  lat: number;
  lng: number;
  image_url: string;
  external_guide_url: string;
}

export interface TourItineraryDay {
  day: string;
  title: string;
  activities: string[];
}

export interface Tour {
  id: number;
  slug: string;
  title: string;
  city: string;
  country: string;
  duration: string;
  departure_from: string;
  price_vnd: number;
  category: string;
  rating: number;
  summary: string;
  itinerary: TourItineraryDay[];
  included: string[];
  excluded: string[];
  payment_policy: string;
  cancellation_policy: string;
  lat: number;
  lng: number;
  image_url: string;
}

export interface TourBooking {
  id: number;
  tour_id: number;
  tour_title: string;
  full_name: string;
  phone_number: string;
  email: string;
  id_card: string;
  address: string;
  departure_date: string;
  guests_count: number;
  unit_price_vnd: number;
  total_price_vnd: number;
  payment_method: 'card' | 'bank_qr';
  payment_status: string;
  notes: string;
  created_at: string;
}

export interface TripScheduleItem {
  id: number;
  destination: string;
  arrival_date: string;
  departure_date: string;
  time_slot: string;
  activity: string;
  estimated_cost_vnd: number;
}

export interface TripNote {
  id: number;
  author_name: string;
  email: string;
  location: string;
  content: string;
  created_at: string;
}

export interface SeasonalGuide {
  id: number;
  city_slug: string;
  city_name: string;
  month: number;
  weather_summary: string;
  highlights: string;
  recommended_spots: string;
  recommended_transport: string;
}

export interface TransportGuide {
  id: number;
  city_slug: string;
  city_name: string;
  mode: string;
  price_range: string;
  duration: string;
  pros: string;
  cons: string;
}

export interface FlightResult {
  id: number;
  flight_code: string;
  from_city: string;
  to_city: string;
  airline: string;
  departure_date: string;
  departure_time: string;
  arrival_time: string;
  seat_class: string;
  price_vnd: number;
  tickets: number;
  total_price_vnd: number;
}

export interface FlightHistoryItem {
  id: number;
  search_type: string;
  query_summary: string;
  result_summary: string;
  created_at: string;
}

export interface MysteryDestination {
  id: number;
  name: string;
  country: string;
  description: string;
  weather: string;
  estimated_cost_vnd: number;
  hobbies: string;
  teaser_hint: string;
  image_url: string;
  lat: number;
  lng: number;
}

export interface FoodReview {
  id: number;
  food_id: number;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface FoodSpot {
  id: number;
  name: string;
  category: string;
  weather_suitability: 'hot' | 'cold' | 'mild';
  street_number: number;
  address: string;
  district: string;
  city: string;
  price_vnd: number;
  rating: number;
  lat: number;
  lng: number;
  image_url: string;
  description: string;
  reviews: FoodReview[];
}

export interface FoodVoucher {
  id: number;
  code: string;
  title: string;
  discount_percent: number;
  max_discount_vnd: number;
  applicable_category: string;
}

export interface Companion {
  id: number;
  name: string;
  age: number;
  gender: 'Male' | 'Female';
  city: string;
  hobbies: string;
  bio: string;
  relationship_status: 'liked_you' | 'suggested' | 'friend';
  avatar_url: string;
  next_destination: string;
  travel_dates: string;
  lastMessage?: {
    content: string;
    sender: 'me' | 'them';
    created_at: string;
  } | null;
}

export interface CompanionMessage {
  id: number;
  companion_id: number;
  sender: 'me' | 'them';
  content: string;
  created_at: string;
}

export interface CommunityComment {
  id: number;
  post_id: number;
  author_name: string;
  content: string;
  created_at: string;
}

export interface CommunityPost {
  id: number;
  author_name: string;
  author_email: string;
  title: string;
  location: string;
  category: 'Culture' | 'Food' | 'Nature' | 'Adventure';
  content: string;
  image_url: string;
  likes_count: number;
  created_at: string;
  comments: CommunityComment[];
}

export interface CurrencyConversionItem {
  id: number;
  amount: number;
  from_currency: string;
  to_currency: string;
  rate: number;
  result: number;
  created_at: string;
}
