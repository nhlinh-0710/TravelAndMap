import { getDb } from './connection.js';

export function initializeSchema(): void {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      phone_number TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL DEFAULT 'Đà Nẵng',
      age INTEGER NOT NULL DEFAULT 20,
      gender TEXT NOT NULL DEFAULT 'Male',
      hobbies TEXT NOT NULL DEFAULT 'Play Sport, Watch movie, Photography',
      bio TEXT NOT NULL DEFAULT 'Yêu thích xê dịch và khám phá ẩm thực địa phương.',
      avatar_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      phone_number TEXT PRIMARY KEY,
      otp_code TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS destinations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      country TEXT NOT NULL,
      city TEXT NOT NULL,
      location_name TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      price_vnd REAL NOT NULL DEFAULT 0,
      rating REAL NOT NULL DEFAULT 4.7,
      people_going INTEGER NOT NULL DEFAULT 18,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      image_url TEXT NOT NULL,
      external_guide_url TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tours (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      city TEXT NOT NULL,
      country TEXT NOT NULL,
      duration TEXT NOT NULL,
      departure_from TEXT NOT NULL,
      price_vnd REAL NOT NULL,
      category TEXT NOT NULL,
      rating REAL NOT NULL DEFAULT 4.8,
      summary TEXT NOT NULL,
      itinerary_json TEXT NOT NULL,
      included_json TEXT NOT NULL,
      excluded_json TEXT NOT NULL,
      payment_policy TEXT NOT NULL,
      cancellation_policy TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      image_url TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tour_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tour_id INTEGER NOT NULL REFERENCES tours(id),
      tour_title TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      email TEXT NOT NULL,
      id_card TEXT NOT NULL,
      address TEXT NOT NULL,
      departure_date TEXT NOT NULL,
      guests_count INTEGER NOT NULL,
      unit_price_vnd REAL NOT NULL,
      total_price_vnd REAL NOT NULL,
      payment_method TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'paid',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS trip_schedules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      destination TEXT NOT NULL,
      arrival_date TEXT NOT NULL,
      departure_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      activity TEXT NOT NULL,
      estimated_cost_vnd REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS trip_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_name TEXT NOT NULL,
      email TEXT NOT NULL,
      location TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS seasonal_guides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      city_slug TEXT NOT NULL,
      city_name TEXT NOT NULL,
      month INTEGER NOT NULL,
      weather_summary TEXT NOT NULL,
      highlights TEXT NOT NULL,
      recommended_spots TEXT NOT NULL,
      recommended_transport TEXT NOT NULL,
      UNIQUE(city_slug, month)
    );

    CREATE TABLE IF NOT EXISTS transport_guides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      city_slug TEXT NOT NULL,
      city_name TEXT NOT NULL,
      mode TEXT NOT NULL,
      price_range TEXT NOT NULL,
      duration TEXT NOT NULL,
      pros TEXT NOT NULL,
      cons TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS flights (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      flight_code TEXT NOT NULL,
      from_city TEXT NOT NULL,
      to_city TEXT NOT NULL,
      airline TEXT NOT NULL,
      departure_date TEXT NOT NULL,
      departure_time TEXT NOT NULL,
      arrival_time TEXT NOT NULL,
      seat_class TEXT NOT NULL,
      price_vnd REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS flight_search_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      search_type TEXT NOT NULL,
      query_summary TEXT NOT NULL,
      result_summary TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS mystery_destinations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      country TEXT NOT NULL,
      description TEXT NOT NULL,
      weather TEXT NOT NULL,
      estimated_cost_vnd INTEGER NOT NULL,
      hobbies TEXT NOT NULL,
      teaser_hint TEXT NOT NULL,
      image_url TEXT NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS currency_conversions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      amount REAL NOT NULL,
      from_currency TEXT NOT NULL,
      to_currency TEXT NOT NULL,
      rate REAL NOT NULL,
      result REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS community_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_name TEXT NOT NULL,
      author_email TEXT NOT NULL,
      title TEXT NOT NULL,
      location TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Culture',
      content TEXT NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      likes_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS community_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS food_spots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      weather_suitability TEXT NOT NULL,
      street_number INTEGER NOT NULL,
      address TEXT NOT NULL,
      district TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT 'Đà Nẵng',
      price_vnd REAL NOT NULL,
      rating REAL NOT NULL DEFAULT 4.5,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      image_url TEXT NOT NULL,
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS food_vouchers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      discount_percent INTEGER NOT NULL,
      max_discount_vnd REAL NOT NULL,
      applicable_category TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS food_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      food_id INTEGER NOT NULL REFERENCES food_spots(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS food_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      items_json TEXT NOT NULL,
      voucher_code TEXT NOT NULL DEFAULT '',
      discount_vnd REAL NOT NULL DEFAULT 0,
      total_vnd REAL NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS companions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      age INTEGER NOT NULL,
      gender TEXT NOT NULL,
      city TEXT NOT NULL,
      hobbies TEXT NOT NULL,
      bio TEXT NOT NULL,
      relationship_status TEXT NOT NULL,
      avatar_url TEXT NOT NULL,
      next_destination TEXT NOT NULL DEFAULT '',
      travel_dates TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS companion_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      companion_id INTEGER NOT NULL REFERENCES companions(id) ON DELETE CASCADE,
      sender TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_destinations_city ON destinations(city);
    CREATE INDEX IF NOT EXISTS idx_destinations_category ON destinations(category);
    CREATE INDEX IF NOT EXISTS idx_flights_route ON flights(from_city, to_city, seat_class);
    CREATE INDEX IF NOT EXISTS idx_companions_filters ON companions(relationship_status, city, gender, age);
    CREATE INDEX IF NOT EXISTS idx_food_weather ON food_spots(weather_suitability, category);
  `);
}
