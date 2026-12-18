-- CreatorOS AI — Migration 004: AI Caption, Hashtag & YouTube Metadata fields
-- Run after 003_script_generator_sections.sql in Supabase SQL Editor.

ALTER TABLE public.captions
  ADD COLUMN IF NOT EXISTS audience TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS keywords TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS caption_variations JSONB NOT NULL DEFAULT '[]'::JSONB,
  ADD COLUMN IF NOT EXISTS cta TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS youtube_title TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS youtube_description TEXT NOT NULL DEFAULT '';
