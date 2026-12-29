/*
 *   This content is licensed according to the W3C Software License at
 *   https://www.w3.org/Consortium/Legal/2015/copyright-software-and-document
 *
 *   File:   tabs-automatic.js
 *
 *   Desc:   Tablist widget that implements ARIA Authoring Practices
 */

/**
 * Returns the tab list that belongs to a tabs block, ignoring the ones of
 * nested tabs blocks: a single tab block is rendered without its own list.
 *
 * @param {HTMLElement} groupNode Tabs root element.
 * @return {HTMLElement|undefined} Tab list, if rendered.
 */
export function getOwnTabNav( groupNode ) {
	return Array.from( groupNode.children ).find( ( child ) =>
		child.classList.contains( 'wp-block-blockparty-tabs-nav' )
	);
}

/**
 * Tablist widget that implements ARIA Authoring Practices (automatic activation).
 */
export class TabsAutomatic {
	/**
	 * @param {HTMLElement} groupNode Tabs root element.
	 */
	constructor( groupNode ) {
		this.tablistNode = groupNode;

		this.tabs = [];

		this.firstTab = null;
		this.lastTab = null;

		this.tabnav = getOwnTabNav( this.tablistNode );
		this.tabs = Array.from( this.tabnav.querySelectorAll( 'a[role=tab]' ) );
		this.tabpanelsNode = this.tabnav.nextElementSibling;

		this.tabpanels = [];

		for ( let i = 0; i < this.tabs.length; i += 1 ) {
			const tab = this.tabs[ i ];
			const tabpanel = this.tabpanelsNode.children[ i ];

			tab.tabIndex = -1;
			tab.setAttribute( 'aria-selected', 'false' );
			this.tabpanels.push( tabpanel );

			tab.addEventListener( 'keydown', this.onKeydown.bind( this ) );
			tab.addEventListener( 'click', this.onClick.bind( this ) );

			if ( ! this.firstTab ) {
				this.firstTab = tab;
			}
			this.lastTab = tab;
		}

		this.setSelectedTab( this.firstTab, false );
		this.initOrientation();
	}

	/**
	 * Sidebar layouts stack the tabs vertically from the desktop breakpoint
	 * (see style.scss): expose it to assistive technologies and enable the
	 * Up / Down arrows there. Left / Right keep working in every layout.
	 *
	 * @return {void}
	 */
	initOrientation() {
		this.isVertical = false;

		const isSidebar =
			this.tablistNode.classList.contains( 'has-align-sidebar-left' ) ||
			this.tablistNode.classList.contains( 'has-align-sidebar-right' );
		if ( ! isSidebar || typeof window.matchMedia !== 'function' ) {
			return;
		}

		// Content saved before 2.0 keeps role="tablist" on the wrapper.
		const tablist =
			! this.tabnav.hasAttribute( 'role' ) &&
			'tablist' === this.tablistNode.getAttribute( 'role' )
				? this.tablistNode
				: this.tabnav;

		const mediaQuery = window.matchMedia( '(min-width: 782px)' );
		const update = () => {
			this.isVertical = mediaQuery.matches;
			if ( this.isVertical ) {
				tablist.setAttribute( 'aria-orientation', 'vertical' );
			} else {
				tablist.removeAttribute( 'aria-orientation' );
			}
		};

		update();
		mediaQuery.addEventListener( 'change', update );
	}

	/**
	 * @param {HTMLElement} currentTab Tab to select.
	 * @param {boolean}     setFocus   Whether to focus the selected tab.
	 * @return {void}
	 */
	setSelectedTab( currentTab, setFocus ) {
		if ( typeof setFocus !== 'boolean' ) {
			setFocus = true;
		}
		for ( let i = 0; i < this.tabs.length; i += 1 ) {
			const tab = this.tabs[ i ];
			if ( currentTab === tab ) {
				tab.parentNode.classList.add( 'is-active' );
				tab.setAttribute( 'aria-selected', 'true' );
				tab.removeAttribute( 'tabindex' );
				this.tabpanels[ i ].classList.remove( 'is-hidden' );
				this.tabpanels[ i ].classList.add( 'is-active' );
				if ( setFocus ) {
					tab.focus();
				}
			} else {
				tab.parentNode.classList.remove( 'is-active' );
				tab.setAttribute( 'aria-selected', 'false' );
				tab.tabIndex = -1;
				this.tabpanels[ i ].classList.add( 'is-hidden' );
				this.tabpanels[ i ].classList.remove( 'is-active' );
			}
		}
	}

	/**
	 * @param {HTMLElement} currentTab Currently selected tab.
	 * @return {void}
	 */
	setSelectedToPreviousTab( currentTab ) {
		let index;

		if ( currentTab === this.firstTab ) {
			this.setSelectedTab( this.lastTab );
		} else {
			index = this.tabs.indexOf( currentTab );
			this.setSelectedTab( this.tabs[ index - 1 ] );
		}
	}

	/**
	 * @param {HTMLElement} currentTab Currently selected tab.
	 * @return {void}
	 */
	setSelectedToNextTab( currentTab ) {
		let index;

		if ( currentTab === this.lastTab ) {
			this.setSelectedTab( this.firstTab );
		} else {
			index = this.tabs.indexOf( currentTab );
			this.setSelectedTab( this.tabs[ index + 1 ] );
		}
	}

	/* EVENT HANDLERS */

	/**
	 * @param {KeyboardEvent} event Keydown event.
	 * @return {void}
	 */
	onKeydown( event ) {
		const tgt = event.currentTarget;
		let flag = false;

		switch ( event.key ) {
			case 'ArrowLeft':
				this.setSelectedToPreviousTab( tgt );
				flag = true;
				break;

			case 'ArrowRight':
				this.setSelectedToNextTab( tgt );
				flag = true;
				break;

			case 'ArrowUp':
				if ( this.isVertical ) {
					this.setSelectedToPreviousTab( tgt );
					flag = true;
				}
				break;

			case 'ArrowDown':
				if ( this.isVertical ) {
					this.setSelectedToNextTab( tgt );
					flag = true;
				}
				break;

			case 'Home':
				this.setSelectedTab( this.firstTab );
				flag = true;
				break;

			case 'End':
				this.setSelectedTab( this.lastTab );
				flag = true;
				break;

			default:
				break;
		}

		if ( flag ) {
			event.stopPropagation();
			event.preventDefault();
		}
	}

	/**
	 * @param {MouseEvent} event Click event.
	 * @return {void}
	 */
	onClick( event ) {
		event.preventDefault();
		this.setSelectedTab( event.currentTarget );
	}
}

/**
 * Initialize all tablist widgets on the page.
 *
 * @since 1.0.0
 * @return {void}
 */
export function initTabs() {
	const tablists = document.querySelectorAll( '.wp-block-blockparty-tabs' );
	for ( let i = 0; i < tablists.length; i++ ) {
		// A single tab is rendered without its tab list: nothing to drive.
		if ( ! getOwnTabNav( tablists[ i ] ) ) {
			continue;
		}
		new TabsAutomatic( tablists[ i ] );
	}
}
