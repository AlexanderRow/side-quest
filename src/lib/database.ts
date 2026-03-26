import Database from 'better-sqlite3'
import path from 'path'

let db: Database.Database | null = null

export function database(): Database.Database {
  if (!db) {
    const dbPath = process.env.NODE_ENV === 'production' 
      ? path.join(process.cwd(), 'data', 'sidequest.db')
      : path.join(process.cwd(), 'sidequest.db')
    
    db = new Database(dbPath)
    initializeDatabase(db)
  }
  return db
}

function initializeDatabase(db: Database.Database) {
  // Enable foreign keys
  db.pragma('foreign_keys = ON')
  
  // Create users table
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      username TEXT UNIQUE,
      total_xp INTEGER DEFAULT 0,
      level INTEGER DEFAULT 1,
      coins INTEGER DEFAULT 0,
      current_streak INTEGER DEFAULT 0,
      streak_shields INTEGER DEFAULT 0,
      last_active_date DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)

  // Create quests table with new columns
  db.exec(`
    CREATE TABLE IF NOT EXISTS quests (
      id INTEGER PRIMARY KEY,
      user_id INTEGER,
      title TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL,
      status TEXT DEFAULT 'active',
      total_xp_reward INTEGER,
      coin_reward INTEGER,
      visibility TEXT DEFAULT 'public' CHECK(visibility IN ('public', 'private')),
      upvotes INTEGER DEFAULT 0,
      downvotes INTEGER DEFAULT 0,
      times_cloned INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `)

  // Create milestones table
  db.exec(`
    CREATE TABLE IF NOT EXISTS milestones (
      id INTEGER PRIMARY KEY,
      quest_id INTEGER,
      title TEXT NOT NULL,
      order_index INTEGER,
      is_completed BOOLEAN DEFAULT FALSE,
      xp_reward INTEGER DEFAULT 50,
      completed_at DATETIME,
      FOREIGN KEY (quest_id) REFERENCES quests (id)
    )
  `)

  // Create tasks table with proof columns
  db.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY,
      milestone_id INTEGER,
      title TEXT NOT NULL,
      is_completed BOOLEAN DEFAULT FALSE,
      xp_reward INTEGER DEFAULT 15,
      completed_at DATETIME,
      proof_url TEXT,
      shared_to_feed INTEGER DEFAULT 0,
      FOREIGN KEY (milestone_id) REFERENCES milestones (id)
    )
  `)

  // Add proof columns to existing tasks table if they don't exist
  try {
    db.exec(`ALTER TABLE tasks ADD COLUMN proof_url TEXT`)
  } catch (e) {
    // Column already exists
  }
  
  try {
    db.exec(`ALTER TABLE tasks ADD COLUMN shared_to_feed INTEGER DEFAULT 0`)
  } catch (e) {
    // Column already exists
  }

  // Create badges table
  db.exec(`
    CREATE TABLE IF NOT EXISTS badges (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      icon TEXT,
      requirement_type TEXT,
      requirement_value INTEGER,
      xp_reward INTEGER DEFAULT 100
    )
  `)

  // Create user_badges table
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_badges (
      id INTEGER PRIMARY KEY,
      user_id INTEGER,
      badge_id INTEGER,
      earned_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id),
      FOREIGN KEY (badge_id) REFERENCES badges (id)
    )
  `)

  // Create quest_votes table
  db.exec(`
    CREATE TABLE IF NOT EXISTS quest_votes (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL,
      quest_id INTEGER NOT NULL,
      vote_type TEXT NOT NULL CHECK(vote_type IN ('up', 'down')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, quest_id),
      FOREIGN KEY (user_id) REFERENCES users (id),
      FOREIGN KEY (quest_id) REFERENCES quests (id)
    )
  `)

  // Create quest_clones table
  db.exec(`
    CREATE TABLE IF NOT EXISTS quest_clones (
      id INTEGER PRIMARY KEY,
      original_quest_id INTEGER NOT NULL,
      cloned_by_user_id INTEGER NOT NULL,
      cloned_quest_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (original_quest_id) REFERENCES quests (id),
      FOREIGN KEY (cloned_by_user_id) REFERENCES users (id),
      FOREIGN KEY (cloned_quest_id) REFERENCES quests (id)
    )
  `)

  // Create reactions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS reactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      task_id INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('fire', 'clap', 'star')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(user_id, task_id, type),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (task_id) REFERENCES tasks(id)
    )
  `)

  // Create friendships table
  db.exec(`
    CREATE TABLE IF NOT EXISTS friendships (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      requester_id INTEGER NOT NULL,
      addressee_id INTEGER NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('pending', 'accepted', 'declined')),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(requester_id, addressee_id),
      FOREIGN KEY (requester_id) REFERENCES users(id),
      FOREIGN KEY (addressee_id) REFERENCES users(id)
    )
  `)

  // Migrate old friendships table schema if needed
  try {
    db.exec(`ALTER TABLE friendships RENAME COLUMN user_id TO requester_id`)
    db.exec(`ALTER TABLE friendships RENAME COLUMN friend_id TO addressee_id`)
  } catch (e) {
    // Columns already renamed or don't exist
  }

  // Create feed_posts table
  db.exec(`
    CREATE TABLE IF NOT EXISTS feed_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quest_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      shared_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      proof_text TEXT,
      proof_image_path TEXT,
      likes INTEGER DEFAULT 0,
      FOREIGN KEY (quest_id) REFERENCES quests(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `)

  // Create index for feed queries
  db.exec(`CREATE INDEX IF NOT EXISTS idx_feed_posts_shared_at ON feed_posts(shared_at DESC)`)
  db.exec(`CREATE INDEX IF NOT EXISTS idx_feed_posts_user_id ON feed_posts(user_id)`)

  // Create notifications table
  db.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('friend_request', 'friend_accepted', 'reaction', 'quest_complete', 'level_up')),
      from_user_id INTEGER,
      reference_id INTEGER,
      message TEXT NOT NULL,
      read INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (from_user_id) REFERENCES users(id)
    )
  `)

  // Insert default user if none exists
  const userExists = db.prepare('SELECT COUNT(*) as count FROM users').get() as any
  if (userExists.count === 0) {
    // Use db.exec with raw SQL to avoid any parameter binding issues
    db.exec(`
      -- Default user
      INSERT INTO users (username, total_xp, level, coins, current_streak) VALUES ('Adventurer', 150, 1, 50, 3);

      -- Sample users
      INSERT INTO users (username, total_xp, level, coins, current_streak) VALUES ('FitQueen', 800, 8, 245, 12);
      INSERT INTO users (username, total_xp, level, coins, current_streak) VALUES ('BookWorm42', 625, 5, 180, 8);
      INSERT INTO users (username, total_xp, level, coins, current_streak) VALUES ('CodeNinja', 1440, 12, 360, 15);
      INSERT INTO users (username, total_xp, level, coins, current_streak) VALUES ('ArtistSoul', 225, 3, 90, 4);
      INSERT INTO users (username, total_xp, level, coins, current_streak) VALUES ('ChefMaster', 900, 6, 220, 10);
      INSERT INTO users (username, total_xp, level, coins, current_streak) VALUES ('TrailBlazer', 1215, 9, 315, 18);
      INSERT INTO users (username, total_xp, level, coins, current_streak) VALUES ('MindfulMaven', 400, 4, 125, 7);
      INSERT INTO users (username, total_xp, level, coins, current_streak) VALUES ('HustleHard', 980, 7, 275, 14);

      -- Original quests (user 1)
      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, total_xp_reward, coin_reward) VALUES (1, 'Morning Fitness Routine', 'Build a consistent morning workout habit', 'Health', 'public', 15, 300, 50);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (1, 'Week 1: Foundation', 1, 75);
      INSERT INTO tasks (milestone_id, title, is_completed, xp_reward) VALUES (1, 'Do 10 push-ups', 1, 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (1, 'Run for 15 minutes', 20);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (1, 'Stretch for 5 minutes', 10);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, total_xp_reward, coin_reward) VALUES (1, 'Master React Fundamentals', 'Complete React course and build projects', 'Learning', 'public', 22, 500, 100);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (2, 'React Basics', 1, 100);
      INSERT INTO tasks (milestone_id, title, is_completed, xp_reward) VALUES (2, 'Complete JSX tutorial', 1, 25);
      INSERT INTO tasks (milestone_id, title, is_completed, xp_reward) VALUES (2, 'Build todo app', 1, 30);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (2, 'Learn React Hooks', 25);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, total_xp_reward, coin_reward) VALUES (1, 'Digital Art Challenge', '30 days of digital illustrations', 'Creative', 'public', 8, 400, 75);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (3, 'Week 1: Character Studies', 1, 80);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (3, 'Draw 3 character portraits', 20);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (3, 'Practice facial expressions', 15);

      -- Public quests from community users
      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, downvotes, times_cloned, total_xp_reward, coin_reward) VALUES (2, 'Run a Half Marathon', 'Train for and complete a half marathon in 12 weeks', 'Health', 'public', 47, 8, 12, 600, 120);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (4, 'Getting Started', 1, 50);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (4, 'Making Progress', 2, 75);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (4, 'Set up training plan', 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (4, 'Buy running shoes', 20);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (5, 'Complete first 5K', 25);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (5, 'Run 10K distance', 15);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, downvotes, times_cloned, total_xp_reward, coin_reward) VALUES (3, 'Read 12 Books This Year', 'Challenge myself to read one book per month', 'Learning', 'public', 156, 12, 89, 450, 90);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (5, 'First Quarter', 1, 50);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (5, 'Second Quarter', 2, 75);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (8, 'Pick first 3 books', 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (8, 'Read book 1', 20);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (9, 'Read book 4', 25);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (9, 'Join a book club', 15);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, downvotes, times_cloned, total_xp_reward, coin_reward) VALUES (4, 'Learn Guitar Basics', 'Master basic guitar chords and play 5 songs', 'Creative', 'public', 23, 4, 7, 350, 70);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (6, 'Basic Chords', 1, 50);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (11, 'Learn G C D chords', 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (11, 'Practice strumming', 20);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, downvotes, times_cloned, total_xp_reward, coin_reward) VALUES (5, 'Cook 30 New Recipes', 'Expand culinary skills with diverse recipes', 'Creative', 'public', 89, 15, 23, 400, 80);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (7, 'First 10 Recipes', 1, 50);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (13, 'Try Italian cuisine', 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (13, 'Try Thai cuisine', 20);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, downvotes, times_cloned, total_xp_reward, coin_reward) VALUES (4, 'Ship a Side Project', 'Build and deploy a complete web application', 'Career', 'public', 203, 28, 156, 800, 160);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (8, 'Planning Phase', 1, 50);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (8, 'Build Phase', 2, 75);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (15, 'Choose tech stack', 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (15, 'Design wireframes', 20);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (16, 'Build MVP', 25);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (16, 'Deploy to production', 15);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, downvotes, times_cloned, total_xp_reward, coin_reward) VALUES (7, 'Daily Meditation for 30 Days', 'Establish a consistent meditation practice', 'Health', 'public', 134, 18, 67, 300, 60);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (9, 'Week 1', 1, 50);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (19, 'Download meditation app', 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (19, 'Complete 5 minute session', 20);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, downvotes, times_cloned, total_xp_reward, coin_reward) VALUES (2, 'Network with 20 Professionals', 'Expand professional network through events and LinkedIn', 'Social', 'public', 31, 5, 8, 250, 50);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (10, 'First Connections', 1, 50);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (21, 'Update LinkedIn profile', 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (21, 'Attend networking event', 20);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, downvotes, times_cloned, total_xp_reward, coin_reward) VALUES (4, 'Complete a Digital Art Portfolio', 'Create 15 finished digital artworks', 'Creative', 'public', 67, 9, 18, 450, 90);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (11, 'First 5 Pieces', 1, 50);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (23, 'Set up digital workspace', 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (23, 'Complete first artwork', 20);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, downvotes, times_cloned, total_xp_reward, coin_reward) VALUES (8, 'Master Public Speaking', 'Join Toastmasters and give 10 speeches', 'Career', 'public', 112, 14, 34, 500, 100);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (12, 'First Speech', 1, 50);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (25, 'Join Toastmasters', 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (25, 'Write first speech', 20);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, downvotes, times_cloned, total_xp_reward, coin_reward) VALUES (6, 'Train for a 5K', 'Go from couch to 5K in 8 weeks', 'Health', 'public', 78, 11, 25, 300, 60);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (13, 'Week 1-2', 1, 50);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (27, 'Walk 30 minutes daily', 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (27, 'Jog 1 mile', 20);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, downvotes, times_cloned, total_xp_reward, coin_reward) VALUES (3, 'Learn Spanish Basics', 'Achieve conversational level Spanish', 'Learning', 'public', 92, 8, 31, 400, 80);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (14, 'Alphabet & Greetings', 1, 50);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (29, 'Learn alphabet', 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (29, 'Practice 10 greetings', 20);

      INSERT INTO quests (user_id, title, description, category, visibility, upvotes, downvotes, times_cloned, total_xp_reward, coin_reward) VALUES (5, 'Start a YouTube Channel', 'Create and publish 20 cooking videos', 'Creative', 'public', 45, 6, 12, 350, 70);
      INSERT INTO milestones (quest_id, title, order_index, xp_reward) VALUES (15, 'Setup & First Video', 1, 50);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (31, 'Set up recording equipment', 15);
      INSERT INTO tasks (milestone_id, title, xp_reward) VALUES (31, 'Film first video', 20);

      -- Sample friendships
      INSERT INTO friendships (requester_id, addressee_id, status) VALUES (2, 1, 'accepted');
      INSERT INTO friendships (requester_id, addressee_id, status) VALUES (1, 4, 'accepted');
      INSERT INTO friendships (requester_id, addressee_id, status) VALUES (3, 1, 'pending');
      INSERT INTO friendships (requester_id, addressee_id, status) VALUES (6, 1, 'pending');

      -- Sample notifications
      INSERT INTO notifications (user_id, type, from_user_id, message) VALUES (1, 'friend_request', 3, 'BookWorm42 sent you a friend request');
      INSERT INTO notifications (user_id, type, from_user_id, message) VALUES (1, 'friend_request', 6, 'ChefMaster sent you a friend request');
      INSERT INTO notifications (user_id, type, from_user_id, reference_id, message) VALUES (1, 'friend_accepted', 2, 1, 'FitQueen accepted your friend request');
    `)
  }

  // Create shop_items table
  db.exec(`
    CREATE TABLE IF NOT EXISTS shop_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      category TEXT NOT NULL CHECK(category IN ('theme', 'avatar', 'powerup', 'template')),
      price INTEGER NOT NULL,
      icon TEXT,
      preview_data TEXT,
      limited BOOLEAN DEFAULT FALSE,
      available BOOLEAN DEFAULT TRUE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)

  // Create user_purchases table
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      item_id INTEGER NOT NULL,
      purchased_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      active BOOLEAN DEFAULT FALSE,
      UNIQUE(user_id, item_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (item_id) REFERENCES shop_items(id)
    )
  `)

  // Create challenges table
  db.exec(`
    CREATE TABLE IF NOT EXISTS challenges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      type TEXT NOT NULL CHECK(type IN ('weekly', 'monthly')),
      target_type TEXT NOT NULL,
      target_value INTEGER NOT NULL,
      reward_xp INTEGER DEFAULT 0,
      reward_coins INTEGER DEFAULT 0,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      active BOOLEAN DEFAULT TRUE
    )
  `)

  // Create user_challenges table
  db.exec(`
    CREATE TABLE IF NOT EXISTS user_challenges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      challenge_id INTEGER NOT NULL,
      progress INTEGER DEFAULT 0,
      completed BOOLEAN DEFAULT FALSE,
      claimed BOOLEAN DEFAULT FALSE,
      completed_at DATETIME,
      UNIQUE(user_id, challenge_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (challenge_id) REFERENCES challenges(id)
    )
  `)

  // Seed shop items if none exist
  const shopItemExists = db.prepare('SELECT COUNT(*) as count FROM shop_items').get() as any
  if (shopItemExists.count === 0) {
    db.exec(`
      -- Themes (50-200 coins)
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Midnight Blue', 'A deep midnight blue gradient for your profile', 'theme', 50, '🌙', '{"from":"#1e3a5f","to":"#0f1b2d"}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Forest Green', 'Lush forest green tones', 'theme', 75, '🌲', '{"from":"#064e3b","to":"#022c22"}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Sunset Orange', 'Warm sunset gradient', 'theme', 100, '🌅', '{"from":"#ea580c","to":"#7c2d12"}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Royal Purple', 'Regal purple hues', 'theme', 100, '👑', '{"from":"#7c3aed","to":"#3b0764"}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Crimson Red', 'Bold crimson fire', 'theme', 150, '🔴', '{"from":"#dc2626","to":"#7f1d1d"}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Ocean Teal', 'Deep ocean teal waves', 'theme', 200, '🌊', '{"from":"#0d9488","to":"#042f2e"}');

      -- Avatar Accessories (100-500 coins)
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Crown Border', 'A golden crown ring around your avatar', 'avatar', 200, '👑', '{"border":"from-amber-400 to-yellow-500","effect":"crown"}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Fire Border', 'Blazing fire ring effect', 'avatar', 300, '🔥', '{"border":"from-orange-500 to-red-500","effect":"fire"}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Ice Border', 'Frosty ice crystal border', 'avatar', 300, '❄️', '{"border":"from-cyan-400 to-blue-500","effect":"ice"}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Galaxy Border', 'Cosmic galaxy swirl border', 'avatar', 500, '🌌', '{"border":"from-purple-500 to-pink-500","effect":"galaxy"}');

      -- Power-ups
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Streak Shield', 'Protects your streak for one missed day. Max 3 stored.', 'powerup', 150, '🛡️', '{"type":"streak_shield","max":3}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('XP Booster 2x', 'Double XP for the next 5 completed tasks', 'powerup', 200, '⚡', '{"type":"xp_booster","multiplier":2,"tasks":5}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Heart Refill', 'Restore motivation — bonus 50 XP instantly', 'powerup', 100, '❤️', '{"type":"heart_refill","xp":50}');

      -- Templates (300-500 coins)
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('30-Day Fitness Challenge', 'Pre-built quest with daily fitness milestones', 'template', 300, '💪', '{"milestones":4,"tasks":12}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Learn a Language', 'Structured language learning quest', 'template', 350, '🗣️', '{"milestones":5,"tasks":15}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Read 12 Books', 'Monthly reading challenge with tracking', 'template', 300, '📚', '{"milestones":4,"tasks":12}');
      INSERT INTO shop_items (name, description, category, price, icon, preview_data) VALUES ('Morning Routine Master', 'Build the perfect morning habits', 'template', 400, '☀️', '{"milestones":3,"tasks":9}');
    `)
  }

  // Seed initial challenges if none exist
  const challengeExists = db.prepare('SELECT COUNT(*) as count FROM challenges').get() as any
  if (challengeExists.count === 0) {
    seedChallenges(db)
  }

  // Insert default badges if none exist
  const badgeExists = db.prepare('SELECT COUNT(*) as count FROM badges').get() as any
  if (badgeExists.count === 0) {
    const badges = [
      ['First Steps', 'Complete your first task', '🎯', 'tasks_completed', 1, 50],
      ['Streak Master', 'Maintain a 7-day streak', '🔥', 'streak_days', 7, 100],
      ['Level Up', 'Reach level 5', '⭐', 'level_reached', 5, 200],
      ['Quest Crusher', 'Complete 10 quests', '⚔️', 'quests_completed', 10, 300],
      ['Dedicated', 'Maintain a 30-day streak', '💎', 'streak_days', 30, 500],
    ]

    const insertBadge = db.prepare(`
      INSERT INTO badges (name, description, icon, requirement_type, requirement_value, xp_reward)
      VALUES (?, ?, ?, ?, ?, ?)
    `)

    badges.forEach(badge => {
      insertBadge.run(...badge)
    })
  }
}

function seedChallenges(db: Database.Database) {
  const now = new Date()
  // Weekly: start on last Monday
  const dayOfWeek = now.getDay()
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  const weekStart = new Date(now)
  weekStart.setDate(now.getDate() + mondayOffset)
  weekStart.setHours(0, 0, 0, 0)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 7)

  // Monthly: start on 1st of current month
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)

  const ws = weekStart.toISOString().split('T')[0]
  const we = weekEnd.toISOString().split('T')[0]
  const ms = monthStart.toISOString().split('T')[0]
  const me = monthEnd.toISOString().split('T')[0]

  db.exec(`
    INSERT INTO challenges (title, description, type, target_type, target_value, reward_xp, reward_coins, start_date, end_date) VALUES
    ('Complete 10 tasks', 'Finish 10 tasks this week to earn bonus rewards', 'weekly', 'tasks_completed', 10, 100, 50, '${ws}', '${we}'),
    ('Earn 500 XP', 'Accumulate 500 XP through quests and tasks', 'weekly', 'xp_earned', 500, 75, 30, '${ws}', '${we}'),
    ('Start a new quest', 'Begin a brand new quest adventure', 'weekly', 'quests_started', 1, 50, 25, '${ws}', '${we}'),
    ('7-day streak', 'Maintain activity for 7 consecutive days', 'weekly', 'streak_days', 7, 150, 75, '${ws}', '${we}'),
    ('Complete 50 tasks', 'A massive task completion challenge', 'monthly', 'tasks_completed', 50, 500, 200, '${ms}', '${me}'),
    ('Earn 3,000 XP', 'Earn a total of 3000 XP this month', 'monthly', 'xp_earned', 3000, 300, 150, '${ms}', '${me}'),
    ('Complete 3 quests', 'Finish 3 full quests this month', 'monthly', 'quests_completed', 3, 400, 175, '${ms}', '${me}'),
    ('30-day streak', 'Maintain a 30-day activity streak', 'monthly', 'streak_days', 30, 1000, 500, '${ms}', '${me}')
  `)
}

export function generateWeeklyChallenges(db: Database.Database) {
  const now = new Date()
  const dayOfWeek = now.getDay()
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  const weekStart = new Date(now)
  weekStart.setDate(now.getDate() + mondayOffset)
  weekStart.setHours(0, 0, 0, 0)
  const weekEnd = new Date(weekStart)
  weekEnd.setDate(weekStart.getDate() + 7)
  const ws = weekStart.toISOString().split('T')[0]
  const we = weekEnd.toISOString().split('T')[0]

  // Check if this week already has challenges
  const existing = db.prepare("SELECT COUNT(*) as count FROM challenges WHERE type='weekly' AND start_date=?").get(ws) as any
  if (existing.count > 0) return

  // Deactivate old weekly challenges
  db.prepare("UPDATE challenges SET active=0 WHERE type='weekly' AND end_date < ?").run(ws)

  const templates = [
    { title: 'Complete 10 tasks', target_type: 'tasks_completed', target_value: 10, reward_xp: 100, reward_coins: 50 },
    { title: 'Complete 15 tasks', target_type: 'tasks_completed', target_value: 15, reward_xp: 150, reward_coins: 75 },
    { title: 'Earn 500 XP', target_type: 'xp_earned', target_value: 500, reward_xp: 75, reward_coins: 30 },
    { title: 'Earn 750 XP', target_type: 'xp_earned', target_value: 750, reward_xp: 100, reward_coins: 50 },
    { title: 'Start a new quest', target_type: 'quests_started', target_value: 1, reward_xp: 50, reward_coins: 25 },
    { title: '7-day streak', target_type: 'streak_days', target_value: 7, reward_xp: 150, reward_coins: 75 },
  ]

  // Pick 4 random challenges
  const shuffled = templates.sort(() => Math.random() - 0.5).slice(0, 4)
  const insert = db.prepare("INSERT INTO challenges (title, description, type, target_type, target_value, reward_xp, reward_coins, start_date, end_date) VALUES (?, ?, 'weekly', ?, ?, ?, ?, ?, ?)")
  for (const c of shuffled) {
    insert.run(c.title, `${c.title} this week`, c.target_type, c.target_value, c.reward_xp, c.reward_coins, ws, we)
  }
}

export function generateMonthlyChallenges(db: Database.Database) {
  const now = new Date()
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  const ms = monthStart.toISOString().split('T')[0]
  const me = monthEnd.toISOString().split('T')[0]

  const existing = db.prepare("SELECT COUNT(*) as count FROM challenges WHERE type='monthly' AND start_date=?").get(ms) as any
  if (existing.count > 0) return

  db.prepare("UPDATE challenges SET active=0 WHERE type='monthly' AND end_date < ?").run(ms)

  const templates = [
    { title: 'Complete 50 tasks', target_type: 'tasks_completed', target_value: 50, reward_xp: 500, reward_coins: 200 },
    { title: 'Earn 3,000 XP', target_type: 'xp_earned', target_value: 3000, reward_xp: 300, reward_coins: 150 },
    { title: 'Complete 3 quests', target_type: 'quests_completed', target_value: 3, reward_xp: 400, reward_coins: 175 },
    { title: '30-day streak', target_type: 'streak_days', target_value: 30, reward_xp: 1000, reward_coins: 500 },
  ]

  const insert = db.prepare("INSERT INTO challenges (title, description, type, target_type, target_value, reward_xp, reward_coins, start_date, end_date) VALUES (?, ?, 'monthly', ?, ?, ?, ?, ?, ?)")
  for (const c of templates) {
    insert.run(c.title, `${c.title} this month`, c.target_type, c.target_value, c.reward_xp, c.reward_coins, ms, me)
  }
}

export function updateChallengeProgress(db: Database.Database, userId: number, targetType: string, incrementBy: number = 1) {
  // Get active challenges matching this target type
  const challenges = db.prepare(`
    SELECT c.* FROM challenges c
    WHERE c.active = 1 AND c.target_type = ? AND date('now') BETWEEN c.start_date AND c.end_date
  `).all(targetType) as any[]

  for (const challenge of challenges) {
    // Upsert user_challenges
    db.prepare(`
      INSERT INTO user_challenges (user_id, challenge_id, progress)
      VALUES (?, ?, ?)
      ON CONFLICT(user_id, challenge_id) DO UPDATE SET
        progress = CASE WHEN completed = 0 THEN progress + ? ELSE progress END
    `).run(userId, challenge.id, incrementBy, incrementBy)

    // Check if now completed
    const uc = db.prepare("SELECT * FROM user_challenges WHERE user_id=? AND challenge_id=?").get(userId, challenge.id) as any
    if (uc && !uc.completed && uc.progress >= challenge.target_value) {
      db.prepare("UPDATE user_challenges SET completed=1, completed_at=CURRENT_TIMESTAMP WHERE id=?").run(uc.id)
    }
  }

  // Also handle streak_days challenges by checking current streak
  if (targetType === 'streak_days') {
    const user = db.prepare("SELECT current_streak FROM users WHERE id=?").get(userId) as any
    if (user) {
      const streakChallenges = db.prepare(`
        SELECT c.* FROM challenges c
        WHERE c.active = 1 AND c.target_type = 'streak_days' AND date('now') BETWEEN c.start_date AND c.end_date
      `).all() as any[]
      for (const ch of streakChallenges) {
        db.prepare(`
          INSERT INTO user_challenges (user_id, challenge_id, progress)
          VALUES (?, ?, ?)
          ON CONFLICT(user_id, challenge_id) DO UPDATE SET
            progress = ?
        `).run(userId, ch.id, user.current_streak, user.current_streak)
        const uc2 = db.prepare("SELECT * FROM user_challenges WHERE user_id=? AND challenge_id=?").get(userId, ch.id) as any
        if (uc2 && !uc2.completed && uc2.progress >= ch.target_value) {
          db.prepare("UPDATE user_challenges SET completed=1, completed_at=CURRENT_TIMESTAMP WHERE id=?").run(uc2.id)
        }
      }
    }
  }
}

export function createNotification(
  userId: number,
  type: string,
  fromUserId: number | null,
  message: string,
  referenceId?: number
) {
  const db = database()
  db.prepare(`
    INSERT INTO notifications (user_id, type, from_user_id, reference_id, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(userId, type, fromUserId, referenceId || null, message)
}

export function closeDatabase() {
  if (db) {
    db.close()
    db = null
  }
}

// Graceful shutdown
process.on('exit', closeDatabase)
process.on('SIGINT', closeDatabase)
process.on('SIGTERM', closeDatabase)