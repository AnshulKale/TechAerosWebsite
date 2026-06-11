/**
 * resolveIcon.js
 * Static map of icon name → Lucide component.
 * Never import from the lucide barrel (kills tree-shaking).
 * Add icons here as new blocks need them.
 */
import {
  Star, Sparkles, Zap, Shield, Globe, Heart, Music, Video,
  Image, Layout, Type, AlignLeft, Minus, Grid, ArrowRight,
  ChevronRight, Megaphone, MessageCircle, Users, Clock, Trophy,
  BadgeCheck, Play, Pause, Volume2, VolumeX, Headphones,
  Download, Link, Mail, X, Youtube, Twitch, Github,
  Box, Layers, PanelLeft,
  Package, ShoppingCart, Rocket, Award, Timer, Gem, Flame,
  Gift, Crown, Gamepad2, Palette, Wand2, Target, ThumbsUp,
} from 'lucide-react';

/** @type {Record<string, import('react').ComponentType>} */
const iconMap = {
  star:           Star,
  sparkles:       Sparkles,
  zap:            Zap,
  shield:         Shield,
  globe:          Globe,
  heart:          Heart,
  music:          Music,
  video:          Video,
  image:          Image,
  layout:         Layout,
  type:           Type,
  'align-left':   AlignLeft,
  minus:          Minus,
  grid:           Grid,
  'arrow-right':  ArrowRight,
  'chevron-right':ChevronRight,
  megaphone:      Megaphone,
  'message-circle':MessageCircle,
  users:          Users,
  clock:          Clock,
  trophy:         Trophy,
  'badge-check':  BadgeCheck,
  play:           Play,
  pause:          Pause,
  'volume-2':     Volume2,
  'volume-x':     VolumeX,
  headphones:     Headphones,
  download:       Download,
  link:           Link,
  mail:           Mail,
  x:              X,
  youtube:        Youtube,
  twitch:         Twitch,
  github:         Github,
  box:            Box,
  layers:         Layers,
  'panel-left':   PanelLeft,
  package:        Package,
  'shopping-cart':ShoppingCart,
  rocket:         Rocket,
  award:          Award,
  timer:          Timer,
  gem:            Gem,
  flame:          Flame,
  gift:           Gift,
  crown:          Crown,
  gamepad:        Gamepad2,
  palette:        Palette,
  wand:           Wand2,
  target:         Target,
  'thumbs-up':    ThumbsUp,
};

/** Resolves an icon name string to a Lucide component. Falls back to Sparkles. */
export function resolveIcon(name) {
  return iconMap[name] ?? Sparkles;
}

/** All valid icon names for use in select field options. */
export const ICON_OPTIONS = Object.keys(iconMap).map(k => ({ label: k, value: k }));
