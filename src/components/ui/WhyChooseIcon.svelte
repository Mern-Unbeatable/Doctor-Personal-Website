<script lang="ts">
	import { HandHeart, ShieldUser, Navigation2, Handshake, HeartHandshake, HeartPulse, Activity, Stethoscope, ShieldCheck, BadgeCheck, Award, Star, ThumbsUp, UserCheck, Users, HandHelping, Clock, CalendarCheck, ClipboardCheck, MessageCircle, Phone, Video, House, MapPin, Hospital, Ambulance, Brain, Microscope, Pill, Syringe, Thermometer, Baby, Bone, Eye, Ear, Lightbulb, GraduationCap, BookOpen, Leaf, Sparkles, Target, Heart, ShieldPlus, CircleCheck, Lock, Globe, Apple, Dumbbell } from '@lucide/svelte';
	import type { WhyChooseIconId } from '../../lib/why-choose/content';

	interface Props {
		name: WhyChooseIconId;
		class?: string;
	}

	let { name, class: className = 'size-6' }: Props = $props();

	const ICONS = {
		'hand-heart': HandHeart,
		'shield-user': ShieldUser,
		'navigation-2': Navigation2,
		'handshake': Handshake,
		'heart-handshake': HeartHandshake,
		'heart-pulse': HeartPulse,
		'activity': Activity,
		'stethoscope': Stethoscope,
		'shield-check': ShieldCheck,
		'badge-check': BadgeCheck,
		'award': Award,
		'star': Star,
		'thumbs-up': ThumbsUp,
		'user-check': UserCheck,
		'users': Users,
		'hand-helping': HandHelping,
		'clock': Clock,
		'calendar-check': CalendarCheck,
		'clipboard-check': ClipboardCheck,
		'message-circle': MessageCircle,
		'phone': Phone,
		'video': Video,
		'house': House,
		'map-pin': MapPin,
		'hospital': Hospital,
		'ambulance': Ambulance,
		'brain': Brain,
		'microscope': Microscope,
		'pill': Pill,
		'syringe': Syringe,
		'thermometer': Thermometer,
		'baby': Baby,
		'bone': Bone,
		'eye': Eye,
		'ear': Ear,
		'lightbulb': Lightbulb,
		'graduation-cap': GraduationCap,
		'book-open': BookOpen,
		'leaf': Leaf,
		'sparkles': Sparkles,
		'target': Target,
		'heart': Heart,
		'shield-plus': ShieldPlus,
		'circle-check': CircleCheck,
		'lock': Lock,
		'globe': Globe,
		'apple': Apple,
		'dumbbell': Dumbbell,
	} as const;

	// An unknown name (an old or hand-edited record) falls back to the handshake, as before.
	const Icon = $derived(ICONS[name] ?? Handshake);

	const stroke = 1.75;
</script>

<Icon class={className} strokeWidth={stroke} aria-hidden="true" />
