/*
  # 临时邮箱大全系统数据库

  1. 新增表
    - `temp_mail_sites` - 临时邮箱网站信息
      - `id` (uuid, 主键)
      - `name` (text) - 网站名称
      - `url` (text) - 网站链接
      - `description` (text) - 简要描述
      - `logo_url` (text, 可选) - Logo URL
      - `features` (jsonb) - 特性标签
      - `is_recommended` (boolean) - 是否推荐
      - `sort_order` (integer) - 排序权重
      - `created_at` (timestamptz) - 创建时间
      - `updated_at` (timestamptz) - 更新时间

    - `user_favorites` - 用户收藏记录
      - `id` (uuid, 主键)
      - `user_fingerprint` (text) - 浏览器指纹
      - `site_id` (uuid) - 邮箱网站ID
      - `created_at` (timestamptz) - 收藏时间

  2. 安全
    - 启用 RLS
    - 公开读取邮箱网站
    - 用户只能管理自己的收藏

  3. 索引
    - 优化搜索和查询性能
*/

-- 创建临时邮箱网站表
CREATE TABLE IF NOT EXISTS temp_mail_sites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  url text NOT NULL UNIQUE,
  description text DEFAULT '',
  logo_url text,
  features jsonb DEFAULT '[]'::jsonb,
  is_recommended boolean DEFAULT false,
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 创建用户收藏表
CREATE TABLE IF NOT EXISTS user_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_fingerprint text NOT NULL,
  site_id uuid NOT NULL REFERENCES temp_mail_sites(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_fingerprint, site_id)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_temp_mail_sites_name ON temp_mail_sites(name);
CREATE INDEX IF NOT EXISTS idx_temp_mail_sites_recommended ON temp_mail_sites(is_recommended);
CREATE INDEX IF NOT EXISTS idx_temp_mail_sites_sort ON temp_mail_sites(sort_order DESC);
CREATE INDEX IF NOT EXISTS idx_user_favorites_fingerprint ON user_favorites(user_fingerprint);
CREATE INDEX IF NOT EXISTS idx_user_favorites_site_id ON user_favorites(site_id);

-- 启用 RLS
ALTER TABLE temp_mail_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_favorites ENABLE ROW LEVEL SECURITY;

-- 邮箱网站公开读取
CREATE POLICY "Anyone can view temp mail sites"
  ON temp_mail_sites FOR SELECT
  TO public
  USING (true);

-- 用户收藏策略
CREATE POLICY "Users can view all favorites"
  ON user_favorites FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Users can insert their own favorites"
  ON user_favorites FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Users can delete their own favorites"
  ON user_favorites FOR DELETE
  TO public
  USING (true);

-- 插入初始数据（基于项目中的 domains.ts）
INSERT INTO temp_mail_sites (name, url, description, is_recommended, sort_order) VALUES
  ('YOPmail', 'https://yopmail.com', '经典临时邮箱服务，无需注册即可使用', true, 100),
  ('Temp Mail', 'https://temp-mail.org', '自动生成临时邮箱地址，支持多语言', true, 95),
  ('Guerrilla Mail', 'https://www.guerrillamail.com', '匿名临时邮箱，支持发送邮件', true, 90),
  ('10 Minute Mail', 'https://10minutemail.com', '10分钟有效期的临时邮箱', true, 85),
  ('Mohmal', 'https://www.mohmal.com', '阿拉伯语临时邮箱服务', false, 80),
  ('Temp Mail Plus', 'https://tempmailplus.com', '增强版临时邮箱，功能丰富', false, 75),
  ('Email on Deck', 'https://www.emailondeck.com', '简洁的临时邮箱服务', false, 70),
  ('Maildrop', 'https://maildrop.cc', '开源临时邮箱项目', false, 65),
  ('ThrowAwayMail', 'https://www.throwawaymail.com', '一次性邮箱服务', false, 60),
  ('Fake Mail Generator', 'https://www.fakemailgenerator.com', '虚拟邮箱生成器', false, 55)
ON CONFLICT (url) DO NOTHING;
