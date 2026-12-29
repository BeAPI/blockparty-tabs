/**
 * @jest-environment jsdom
 */

/**
 * Internal dependencies
 */
import {
	TabsAutomatic,
	initTabs,
} from '../../src/blockparty-tabs/tabs-automatic';

/**
 * Builds a minimal accessible tabs markup tree for unit tests.
 *
 * @param {number} count Number of tabs/panels.
 * @return {HTMLElement} Root tabs element.
 */
const createTabsMarkup = ( count = 3 ) => {
	const root = document.createElement( 'div' );
	root.className = 'wp-block-blockparty-tabs';

	const nav = document.createElement( 'ul' );
	nav.className = 'wp-block-blockparty-tabs-nav';
	nav.setAttribute( 'role', 'tablist' );

	const panels = document.createElement( 'section' );
	panels.className = 'wp-block-blockparty-tabs-panels';

	for ( let i = 0; i < count; i += 1 ) {
		const item = document.createElement( 'li' );
		item.className = 'wp-block-blockparty-tabs-nav-item';
		if ( 0 === i ) {
			item.classList.add( 'is-active' );
		}

		const tab = document.createElement( 'a' );
		tab.id = `block-tab-0-${ i }`;
		tab.href = `#block-tab-0-${ i }`;
		tab.setAttribute( 'role', 'tab' );
		tab.setAttribute( 'aria-controls', `block-panel-0-${ i }` );
		tab.setAttribute( 'aria-selected', 0 === i ? 'true' : 'false' );
		tab.tabIndex = 0 === i ? 0 : -1;
		tab.textContent = `Tab ${ i + 1 }`;
		item.appendChild( tab );
		nav.appendChild( item );

		const panel = document.createElement( 'div' );
		panel.id = `block-panel-0-${ i }`;
		panel.setAttribute( 'role', 'tabpanel' );
		panel.setAttribute( 'aria-labelledby', `block-tab-0-${ i }` );
		panel.className = `wp-block-blockparty-tabs-panel-item ${
			0 === i ? 'is-active' : 'is-hidden'
		}`;
		panel.textContent = `Panel ${ i + 1 }`;
		panels.appendChild( panel );
	}

	root.appendChild( nav );
	root.appendChild( panels );
	document.body.appendChild( root );

	return root;
};

describe( 'TabsAutomatic', () => {
	afterEach( () => {
		document.body.innerHTML = '';
	} );

	it( 'selects the first tab on init without forcing focus', () => {
		const root = createTabsMarkup( 3 );
		const widget = new TabsAutomatic( root );
		const tabs = root.querySelectorAll( 'a[role=tab]' );
		const panels = root.querySelectorAll( '[role=tabpanel]' );

		expect( tabs[ 0 ].getAttribute( 'aria-selected' ) ).toBe( 'true' );
		expect( tabs[ 0 ].hasAttribute( 'tabindex' ) ).toBe( false );
		expect( panels[ 0 ].classList.contains( 'is-hidden' ) ).toBe( false );
		expect( panels[ 1 ].classList.contains( 'is-hidden' ) ).toBe( true );
		expect( panels[ 2 ].classList.contains( 'is-hidden' ) ).toBe( true );
		expect( widget.firstTab ).toBe( tabs[ 0 ] );
	} );

	it( 'activates the clicked tab and hides other panels', () => {
		const root = createTabsMarkup( 3 );
		new TabsAutomatic( root );
		const tabs = root.querySelectorAll( 'a[role=tab]' );
		const panels = root.querySelectorAll( '[role=tabpanel]' );

		tabs[ 1 ].dispatchEvent(
			new MouseEvent( 'click', { bubbles: true, cancelable: true } )
		);

		expect( tabs[ 1 ].getAttribute( 'aria-selected' ) ).toBe( 'true' );
		expect( tabs[ 0 ].getAttribute( 'aria-selected' ) ).toBe( 'false' );
		expect( panels[ 1 ].classList.contains( 'is-active' ) ).toBe( true );
		expect( panels[ 1 ].classList.contains( 'is-hidden' ) ).toBe( false );
		expect( panels[ 0 ].classList.contains( 'is-hidden' ) ).toBe( true );
	} );

	it( 'moves selection with ArrowRight and wraps from last to first', () => {
		const root = createTabsMarkup( 3 );
		new TabsAutomatic( root );
		const tabs = [ ...root.querySelectorAll( 'a[role=tab]' ) ];

		tabs[ 0 ].dispatchEvent(
			new KeyboardEvent( 'keydown', {
				key: 'ArrowRight',
				bubbles: true,
				cancelable: true,
			} )
		);
		expect( tabs[ 1 ].getAttribute( 'aria-selected' ) ).toBe( 'true' );

		tabs[ 2 ].focus();
		tabs[ 2 ].dispatchEvent(
			new MouseEvent( 'click', { bubbles: true, cancelable: true } )
		);
		tabs[ 2 ].dispatchEvent(
			new KeyboardEvent( 'keydown', {
				key: 'ArrowRight',
				bubbles: true,
				cancelable: true,
			} )
		);
		expect( tabs[ 0 ].getAttribute( 'aria-selected' ) ).toBe( 'true' );
	} );

	it( 'supports Home and End keys', () => {
		const root = createTabsMarkup( 3 );
		new TabsAutomatic( root );
		const tabs = root.querySelectorAll( 'a[role=tab]' );

		tabs[ 1 ].dispatchEvent(
			new MouseEvent( 'click', { bubbles: true, cancelable: true } )
		);
		tabs[ 1 ].dispatchEvent(
			new KeyboardEvent( 'keydown', {
				key: 'End',
				bubbles: true,
				cancelable: true,
			} )
		);
		expect( tabs[ 2 ].getAttribute( 'aria-selected' ) ).toBe( 'true' );

		tabs[ 2 ].dispatchEvent(
			new KeyboardEvent( 'keydown', {
				key: 'Home',
				bubbles: true,
				cancelable: true,
			} )
		);
		expect( tabs[ 0 ].getAttribute( 'aria-selected' ) ).toBe( 'true' );
	} );

	it( 'skips a tabs block rendered without its tab list (single tab)', () => {
		const single = document.createElement( 'div' );
		single.className = 'wp-block-blockparty-tabs is-single-tab';
		single.innerHTML =
			'<section class="wp-block-blockparty-tabs-panels"><div class="wp-block-blockparty-tabs-panel-item is-active">Panel</div></section>';
		document.body.appendChild( single );
		const root = createTabsMarkup( 2 );

		expect( () => initTabs() ).not.toThrow();
		expect(
			single
				.querySelector( '.wp-block-blockparty-tabs-panel-item' )
				.classList.contains( 'is-hidden' )
		).toBe( false );
		expect( root.querySelectorAll( 'a[aria-selected=true]' ).length ).toBe(
			1
		);
	} );

	it( 'does not drive the tab list of a nested tabs block (single tab parent)', () => {
		const parent = document.createElement( 'div' );
		parent.className =
			'wp-block-blockparty-tabs has-align-sidebar-left is-single-tab';
		const panels = document.createElement( 'section' );
		panels.className = 'wp-block-blockparty-tabs-panels';
		const panel = document.createElement( 'div' );
		panel.className = 'wp-block-blockparty-tabs-panel-item is-active';
		panels.appendChild( panel );
		parent.appendChild( panels );
		document.body.appendChild( parent );
		const nested = createTabsMarkup( 2 );
		panel.appendChild( nested );

		const originalMatchMedia = window.matchMedia;
		window.matchMedia = jest.fn( () => ( {
			matches: true,
			addEventListener: jest.fn(),
		} ) );
		const clickSpy = jest.spyOn( TabsAutomatic.prototype, 'onClick' );

		initTabs();
		nested.querySelectorAll( 'a[role=tab]' )[ 1 ].click();

		expect(
			nested
				.querySelector( '[role=tablist]' )
				.hasAttribute( 'aria-orientation' )
		).toBe( false );
		// Only the nested block's own widget handles its tabs.
		expect( clickSpy ).toHaveBeenCalledTimes( 1 );

		clickSpy.mockRestore();
		window.matchMedia = originalMatchMedia;
	} );

	describe( 'orientation', () => {
		const originalMatchMedia = window.matchMedia;

		/**
		 * Mocks window.matchMedia with a fixed result.
		 *
		 * @param {boolean} matches Whether the media query matches.
		 */
		const mockMatchMedia = ( matches ) => {
			window.matchMedia = jest.fn( () => ( {
				matches,
				addEventListener: jest.fn(),
			} ) );
		};

		/**
		 * Dispatches a keydown on the selected tab and returns the new selection.
		 *
		 * @param {HTMLElement} root Tabs root element.
		 * @param {string}      key  Key name.
		 * @return {string} ID of the selected tab after the key press.
		 */
		const press = ( root, key ) => {
			root.querySelector( 'a[aria-selected=true]' ).dispatchEvent(
				new KeyboardEvent( 'keydown', {
					key,
					bubbles: true,
					cancelable: true,
				} )
			);
			return root.querySelector( 'a[aria-selected=true]' ).id;
		};

		afterEach( () => {
			window.matchMedia = originalMatchMedia;
		} );

		it.each( [ 'has-align-sidebar-left', 'has-align-sidebar-right' ] )(
			'is vertical in %s on desktop and handles Up / Down',
			( modeClass ) => {
				mockMatchMedia( true );
				const root = createTabsMarkup( 3 );
				root.classList.add( modeClass );
				new TabsAutomatic( root );
				const nav = root.querySelector( '[role=tablist]' );

				expect( nav.getAttribute( 'aria-orientation' ) ).toBe(
					'vertical'
				);
				expect( press( root, 'ArrowDown' ) ).toBe( 'block-tab-0-1' );
				expect( press( root, 'ArrowUp' ) ).toBe( 'block-tab-0-0' );
				expect( press( root, 'ArrowUp' ) ).toBe( 'block-tab-0-2' );
				// Left / Right keep working.
				expect( press( root, 'ArrowRight' ) ).toBe( 'block-tab-0-0' );
			}
		);

		it( 'sets the orientation on the legacy wrapper tablist (content saved before 2.0)', () => {
			mockMatchMedia( true );
			const root = createTabsMarkup( 3 );
			root.classList.add( 'has-align-sidebar-left' );
			root.setAttribute( 'role', 'tablist' );
			const nav = root.querySelector( '.wp-block-blockparty-tabs-nav' );
			nav.removeAttribute( 'role' );
			new TabsAutomatic( root );

			expect( root.getAttribute( 'aria-orientation' ) ).toBe(
				'vertical'
			);
			expect( nav.hasAttribute( 'aria-orientation' ) ).toBe( false );
			expect( press( root, 'ArrowDown' ) ).toBe( 'block-tab-0-1' );
		} );

		it( 'stays horizontal in sidebar mode below the desktop breakpoint', () => {
			mockMatchMedia( false );
			const root = createTabsMarkup( 3 );
			root.classList.add( 'has-align-sidebar-left' );
			new TabsAutomatic( root );

			expect(
				root
					.querySelector( '[role=tablist]' )
					.hasAttribute( 'aria-orientation' )
			).toBe( false );
			expect( press( root, 'ArrowDown' ) ).toBe( 'block-tab-0-0' );
		} );

		it( 'ignores Up / Down in top layouts', () => {
			mockMatchMedia( true );
			const root = createTabsMarkup( 3 );
			root.classList.add( 'has-align-top-left' );
			new TabsAutomatic( root );

			expect(
				root
					.querySelector( '[role=tablist]' )
					.hasAttribute( 'aria-orientation' )
			).toBe( false );
			expect( press( root, 'ArrowDown' ) ).toBe( 'block-tab-0-0' );
			expect( window.matchMedia ).not.toHaveBeenCalled();
		} );
	} );
} );
