/** One item of the menu of a dashboard. */
export interface NavItem {
	id: string;
	label: string;
	/** A small number shown on the item, for example unread messages. */
	badge?: number;
}
