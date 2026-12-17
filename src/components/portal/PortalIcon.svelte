<script lang="ts">
	import {
		Award,
		Calendar,
		ChevronsLeft,
		ChevronsRight,
		CircleHelp,
		FileText,
		House,
		LayoutGrid,
		LogOut,
		Mail,
		MessageCircle,
		Star,
		Tag,
		UserRound,
		Users,
	} from '@lucide/svelte';
	import type { IconName } from '../../lib/portal/icons';

	interface Props {
		name: IconName;
		class?: string;
	}

	let { name, class: className = 'size-[1.15rem] shrink-0' }: Props = $props();

	const ICONS = {
		grid: LayoutGrid,
		home: House,
		tag: Tag,
		help: CircleHelp,
		award: Award,
		calendar: Calendar,
		users: Users,
		file: FileText,
		star: Star,
		user: UserRound,
		chat: MessageCircle,
		mail: Mail,
		logout: LogOut,
		'chevrons-left': ChevronsLeft,
		'chevrons-right': ChevronsRight,
	} satisfies Record<IconName, unknown>;

	const Icon = $derived(ICONS[name]);
</script>

<Icon class={className} strokeWidth={1.7} aria-hidden="true" />
