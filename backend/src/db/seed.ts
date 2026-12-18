import { getDb } from './connection.js';
import {
  SEED_COMMUNITY_POSTS,
  SEED_COMPANIONS,
  SEED_DESTINATIONS,
  SEED_FLIGHTS,
  SEED_FOOD_SPOTS,
  SEED_FOOD_VOUCHERS,
  SEED_MYSTERY_DESTINATIONS,
  SEED_SEASONAL_GUIDES,
  SEED_TOURS,
  SEED_TRANSPORT_GUIDES,
} from './seedData.js';

export function seedDatabaseIfEmpty(): void {
  const db = getDb();

  const existingTours = db.prepare('SELECT COUNT(*) as cnt FROM tours').get() as { cnt: number };
  if (existingTours.cnt > 0) {
    return;
  }

  db.exec('BEGIN TRANSACTION;');
  try {
    // 1. Default demo user (Minh Huy from original SettingcuaME + contact phone)
    db.prepare(
      `INSERT INTO users (phone_number, name, email, address, age, gender, hobbies, bio)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      '0384012896',
      'Minh Huy',
      'minhhuy.travel@gmail.com',
      'Đà Nẵng',
      20,
      'Male',
      'Thể thao, Xem phim, Nhiếp ảnh du lịch',
      'Sinh viên mê xê dịch, thích khám phá các cung đường ven biển miền Trung và ẩm thực địa phương.'
    );

    // 2. Destinations
    const insertDest = db.prepare(`
      INSERT INTO destinations (
        country, city, location_name, address, category, description,
        price_vnd, rating, people_going, lat, lng, image_url, external_guide_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const d of SEED_DESTINATIONS) {
      insertDest.run(
        d.country,
        d.city,
        d.location_name,
        d.address,
        d.category,
        d.description,
        d.price_vnd,
        d.rating,
        d.people_going,
        d.lat,
        d.lng,
        d.image_url,
        d.external_guide_url
      );
    }

    // 3. Tours
    const insertTour = db.prepare(`
      INSERT INTO tours (
        slug, title, city, country, duration, departure_from, price_vnd, category,
        rating, summary, itinerary_json, included_json, excluded_json,
        payment_policy, cancellation_policy, lat, lng, image_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const t of SEED_TOURS) {
      insertTour.run(
        t.slug,
        t.title,
        t.city,
        t.country,
        t.duration,
        t.departure_from,
        t.price_vnd,
        t.category,
        t.rating,
        t.summary,
        JSON.stringify(t.itinerary),
        JSON.stringify(t.included),
        JSON.stringify(t.excluded),
        t.payment_policy,
        t.cancellation_policy,
        t.lat,
        t.lng,
        t.image_url
      );
    }

    // Seed 1 sample booking so Bookings table looks great immediately
    db.prepare(`
      INSERT INTO tour_bookings (
        tour_id, tour_title, full_name, phone_number, email, id_card,
        address, departure_date, guests_count, unit_price_vnd, total_price_vnd,
        payment_method, payment_status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      1,
      'Tour Đà Nẵng - Hội An - Bà Nà Hills 3N2Đ',
      'Minh Huy',
      '0384012896',
      'minhhuy.travel@gmail.com',
      '048204001234',
      'Hải Châu, Đà Nẵng',
      '2026-06-15',
      2,
      3500000,
      7000000,
      'bank_qr',
      'paid',
      'Ưu tiên phòng tầng cao hướng biển Mỹ Khê'
    );

    // 4. Food Spots, Vouchers & Sample Reviews
    const insertFood = db.prepare(`
      INSERT INTO food_spots (
        name, category, weather_suitability, street_number, address, district,
        price_vnd, rating, lat, lng, image_url, description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const f of SEED_FOOD_SPOTS) {
      insertFood.run(
        f.name,
        f.category,
        f.weather_suitability,
        f.street_number,
        f.address,
        f.district,
        f.price_vnd,
        f.rating,
        f.lat,
        f.lng,
        f.image_url,
        f.description
      );
    }

    const insertVoucher = db.prepare(`
      INSERT INTO food_vouchers (code, title, discount_percent, max_discount_vnd, applicable_category)
      VALUES (?, ?, ?, ?, ?)
    `);
    for (const v of SEED_FOOD_VOUCHERS) {
      insertVoucher.run(v.code, v.title, v.discount_percent, v.max_discount_vnd, v.applicable_category);
    }

    const insertFoodReview = db.prepare(`
      INSERT INTO food_reviews (food_id, author_name, rating, comment) VALUES (?, ?, ?, ?)
    `);
    insertFoodReview.run(1, 'Thanh Thuỳ', 5, 'Bún giò heo rất ngon, nước lèo thanh ngọt chuẩn Đà Nẵng!');
    insertFoodReview.run(1, 'Quốc Huy', 4, 'Giá cả hợp lý, giò mềm, rau sống sạch sẽ rất đáng thử.');
    insertFoodReview.run(4, 'Gia Linh', 5, 'Kem ốc quế mát lạnh giải nhiệt mùa hè cực đã!');
    insertFoodReview.run(9, 'Minh Hoàng', 4, 'Bánh canh dốc có hương vị bột gạo truyền thống rất đặc biệt.');
    insertFoodReview.run(12, 'Ngọc Mai', 5, 'Mẹt bún đậu mắm tôm Cô Ren đầy đặn, chả cốm chiên nóng giòn!');
    insertFoodReview.run(15, 'Tony Nguyễn', 4, 'Mì cay cấp độ 3 vừa miệng, hải sản tươi, phục vụ nhanh.');

    // 5. Companions & Initial Friend Chat Threads
    const insertCompanion = db.prepare(`
      INSERT INTO companions (
        name, age, gender, city, hobbies, bio, relationship_status,
        avatar_url, next_destination, travel_dates
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertChat = db.prepare(`
      INSERT INTO companion_messages (companion_id, sender, content) VALUES (?, ?, ?)
    `);

    for (const c of SEED_COMPANIONS) {
      const res = insertCompanion.run(
        c.name,
        c.age,
        c.gender,
        c.city,
        c.hobbies,
        c.bio,
        c.relationship_status,
        c.avatar_url,
        c.next_destination,
        c.travel_dates
      );
      const compId = Number(res.lastInsertRowid);
      if (c.name === 'Minh Hoàng') {
        insertChat.run(compId, 'them', 'Hello! Chủ nhật này chạy đèo Hải Vân ngắm bình minh không?');
        insertChat.run(compId, 'me', 'Chốt luôn! 5h15 tập trung ở cầu Rồng nhé.');
      } else if (c.name === 'Bảo Hân') {
        insertChat.run(compId, 'them', 'Chào buổi sáng! Thứ Bảy vào Hội An mình dẫn đi uống nước Mót nhé.');
      } else if (c.name === 'Anh Tuấn') {
        insertChat.run(compId, 'them', 'Hẹn gặp lại ở Hà Nội tháng sau nha, nhớ giữ lịch đi Ninh Bình!');
      } else if (c.name === 'Gia Phú') {
        insertChat.run(compId, 'them', 'Cảm ơn cậu vì danh sách quán bún mắm nêm siêu đỉnh ở Cẩm Lệ!');
      }
    }

    // 6. Mystery Travel
    const insertMystery = db.prepare(`
      INSERT INTO mystery_destinations (
        name, country, description, weather, estimated_cost_vnd,
        hobbies, teaser_hint, image_url, lat, lng
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const m of SEED_MYSTERY_DESTINATIONS) {
      insertMystery.run(
        m.name,
        m.country,
        m.description,
        m.weather,
        m.estimated_cost_vnd,
        m.hobbies,
        m.teaser_hint,
        m.image_url,
        m.lat,
        m.lng
      );
    }

    // 7. Flights
    const insertFlight = db.prepare(`
      INSERT INTO flights (
        flight_code, from_city, to_city, airline, departure_date,
        departure_time, arrival_time, seat_class, price_vnd
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const fl of SEED_FLIGHTS) {
      insertFlight.run(
        fl.flight_code,
        fl.from_city,
        fl.to_city,
        fl.airline,
        fl.departure_date,
        fl.departure_time,
        fl.arrival_time,
        fl.seat_class,
        fl.price_vnd
      );
    }

    // 8. Transport & Seasonal Guides
    const insertTransport = db.prepare(`
      INSERT INTO transport_guides (city_slug, city_name, mode, price_range, duration, pros, cons)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const tr of SEED_TRANSPORT_GUIDES) {
      insertTransport.run(tr.city_slug, tr.city_name, tr.mode, tr.price_range, tr.duration, tr.pros, tr.cons);
    }

    const insertSeasonal = db.prepare(`
      INSERT INTO seasonal_guides (
        city_slug, city_name, month, weather_summary, highlights, recommended_spots, recommended_transport
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const sg of SEED_SEASONAL_GUIDES) {
      insertSeasonal.run(
        sg.city_slug,
        sg.city_name,
        sg.month,
        sg.weather_summary,
        sg.highlights,
        sg.recommended_spots,
        sg.recommended_transport
      );
    }

    // 9. Trip Schedules & Notes samples
    db.prepare(`
      INSERT INTO trip_schedules (destination, arrival_date, departure_date, time_slot, activity, estimated_cost_vnd)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run('Đà Nẵng - Khách sạn Mỹ Khê', '2026-06-15', '2026-06-17', '05:30 - 08:00', 'Đón bình minh biển Mỹ Khê & ăn sáng Bún Giò Heo Trường Chinh', 120000);
    db.prepare(`
      INSERT INTO trip_schedules (destination, arrival_date, departure_date, time_slot, activity, estimated_cost_vnd)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run('Phố cổ Hội An', '2026-06-15', '2026-06-17', '17:00 - 21:30', 'Thả đèn hoa đăng sông Hoài, ăn Cao Lầu & chè mè đen', 350000);

    db.prepare(`
      INSERT INTO trip_notes (author_name, email, location, content)
      VALUES (?, ?, ?, ?)
    `).run(
      'Minh Huy',
      'minhhuy.travel@gmail.com',
      'Đà Lạt - Cầu Đất',
      'Nhớ mang áo giữ nhiệt khi đi săn mây lúc 4h30 sáng vì nhiệt độ trên đồi chè thấp hơn trung tâm khoảng 4-5 độ C.'
    );

    // 10. Community Posts & Comments
    const insertPost = db.prepare(`
      INSERT INTO community_posts (author_name, author_email, title, location, category, content, image_url, likes_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertComment = db.prepare(`
      INSERT INTO community_comments (post_id, author_name, content) VALUES (?, ?, ?)
    `);
    for (const p of SEED_COMMUNITY_POSTS) {
      const postRes = insertPost.run(
        p.author_name,
        p.author_email,
        p.title,
        p.location,
        p.category,
        p.content,
        p.image_url,
        p.likes_count
      );
      const postId = Number(postRes.lastInsertRowid);
      for (const cm of p.comments) {
        insertComment.run(postId, cm.author_name, cm.content);
      }
    }

    // 11. Sample Currency Conversion History
    db.prepare(`
      INSERT INTO currency_conversions (amount, from_currency, to_currency, rate, result)
      VALUES (?, ?, ?, ?, ?)
    `).run(250, 'USD', 'VND', 25400, 6350000);

    db.exec('COMMIT;');
  } catch (err) {
    db.exec('ROLLBACK;');
    throw err;
  }
}
