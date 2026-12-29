/**
 * WordPress dependencies
 */
import { test, expect } from '../utils/fixtures';

const TABS_MARKUP = `<!-- wp:blockparty/tabs -->
<div class="wp-block-blockparty-tabs has-align-top-left"><!-- wp:blockparty/tabs-nav -->
<ul class="wp-block-blockparty-tabs-nav" role="tablist"><!-- wp:blockparty/tabs-nav-item {"label":"First tab","linkId":"block-tab-e2e-0","panelId":"block-panel-e2e-0","index":0} -->
<li class="wp-block-blockparty-tabs-nav-item is-active"><a id="block-tab-e2e-0" role="tab" aria-controls="block-panel-e2e-0" aria-selected="true" class="wp-block-blockparty-tabs-nav-link" href="#block-tab-e2e-0"><span>First tab</span></a></li>
<!-- /wp:blockparty/tabs-nav-item -->

<!-- wp:blockparty/tabs-nav-item {"label":"Second tab","linkId":"block-tab-e2e-1","panelId":"block-panel-e2e-1","index":1} -->
<li class="wp-block-blockparty-tabs-nav-item"><a id="block-tab-e2e-1" role="tab" aria-controls="block-panel-e2e-1" aria-selected="false" tabindex="-1" class="wp-block-blockparty-tabs-nav-link" href="#block-tab-e2e-1"><span>Second tab</span></a></li>
<!-- /wp:blockparty/tabs-nav-item -->

<!-- wp:blockparty/tabs-nav-item {"label":"Third tab","linkId":"block-tab-e2e-2","panelId":"block-panel-e2e-2","index":2} -->
<li class="wp-block-blockparty-tabs-nav-item"><a id="block-tab-e2e-2" role="tab" aria-controls="block-panel-e2e-2" aria-selected="false" tabindex="-1" class="wp-block-blockparty-tabs-nav-link" href="#block-tab-e2e-2"><span>Third tab</span></a></li>
<!-- /wp:blockparty/tabs-nav-item --></ul>
<!-- /wp:blockparty/tabs-nav -->

<!-- wp:blockparty/tabs-panels -->
<section class="wp-block-blockparty-tabs-panels"><!-- wp:blockparty/tabs-panel-item {"panelId":"block-panel-e2e-0","linkId":"block-tab-e2e-0","index":0} -->
<div role="tabpanel" tabindex="0" class="wp-block-blockparty-tabs-panel-item is-active" id="block-panel-e2e-0" aria-labelledby="block-tab-e2e-0"><div class="wp-block-blockparty-tabs-panel-item__inner"><!-- wp:paragraph -->
<p>First panel content</p>
<!-- /wp:paragraph --></div></div>
<!-- /wp:blockparty/tabs-panel-item -->

<!-- wp:blockparty/tabs-panel-item {"panelId":"block-panel-e2e-1","linkId":"block-tab-e2e-1","index":1} -->
<div role="tabpanel" tabindex="0" class="wp-block-blockparty-tabs-panel-item is-hidden" id="block-panel-e2e-1" aria-labelledby="block-tab-e2e-1"><div class="wp-block-blockparty-tabs-panel-item__inner"><!-- wp:paragraph -->
<p>Second panel content</p>
<!-- /wp:paragraph --></div></div>
<!-- /wp:blockparty/tabs-panel-item -->

<!-- wp:blockparty/tabs-panel-item {"panelId":"block-panel-e2e-2","linkId":"block-tab-e2e-2","index":2} -->
<div role="tabpanel" tabindex="0" class="wp-block-blockparty-tabs-panel-item is-hidden" id="block-panel-e2e-2" aria-labelledby="block-tab-e2e-2"><div class="wp-block-blockparty-tabs-panel-item__inner"><!-- wp:paragraph -->
<p>Third panel content</p>
<!-- /wp:paragraph --></div></div>
<!-- /wp:blockparty/tabs-panel-item --></section>
<!-- /wp:blockparty/tabs-panels --></div>
<!-- /wp:blockparty/tabs -->`;

test.describe( 'Blockparty Tabs frontend', () => {
	let post;

	test.beforeEach( async ( { requestUtils } ) => {
		post = await requestUtils.createPost( {
			title: 'Blockparty Tabs E2E',
			content: TABS_MARKUP,
			status: 'publish',
		} );
	} );

	test.afterEach( async ( { requestUtils } ) => {
		if ( post?.id ) {
			await requestUtils.rest( {
				method: 'DELETE',
				path: `/wp/v2/posts/${ post.id }`,
				params: { force: true },
			} );
		}
	} );

	test( 'renders ARIA tablist and switches panels on click and keyboard', async ( {
		page,
	} ) => {
		await page.goto( post.link );

		const tabsRoot = page.locator( '.wp-block-blockparty-tabs' );
		await expect( tabsRoot ).toBeVisible();

		const tabs = page.getByRole( 'tab' );
		await expect( tabs ).toHaveCount( 3 );
		await expect( tabs.nth( 0 ) ).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect( page.getByText( 'First panel content' ) ).toBeVisible();

		await tabs.nth( 1 ).click();
		await expect( tabs.nth( 1 ) ).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect( page.getByText( 'Second panel content' ) ).toBeVisible();
		await expect( page.getByText( 'First panel content' ) ).toBeHidden();

		await tabs.nth( 1 ).press( 'ArrowRight' );
		await expect( tabs.nth( 2 ) ).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect( page.getByText( 'Third panel content' ) ).toBeVisible();

		await tabs.nth( 2 ).press( 'Home' );
		await expect( tabs.nth( 0 ) ).toHaveAttribute(
			'aria-selected',
			'true'
		);
		await expect( page.getByText( 'First panel content' ) ).toBeVisible();
	} );

	test.describe( 'single tab', () => {
		let singlePost;

		test.beforeEach( async ( { requestUtils } ) => {
			// Keep only the first nav item and the first panel.
			const content = TABS_MARKUP.replace(
				/<!-- wp:blockparty\/tabs-nav-item {"label":"Second tab"[\s\S]*?<\/ul>/,
				'</ul>'
			).replace(
				/<!-- wp:blockparty\/tabs-panel-item {"panelId":"block-panel-e2e-1"[\s\S]*?<\/section>/,
				'</section>'
			);
			singlePost = await requestUtils.createPost( {
				title: 'Blockparty Tabs single tab E2E',
				content,
				status: 'publish',
			} );
		} );

		test.afterEach( async ( { requestUtils } ) => {
			if ( singlePost?.id ) {
				await requestUtils.rest( {
					method: 'DELETE',
					path: `/wp/v2/posts/${ singlePost.id }`,
					params: { force: true },
				} );
			}
		} );

		test( 'shows the content without the tab list', async ( { page } ) => {
			const errors = [];
			page.on( 'pageerror', ( error ) => errors.push( error.message ) );

			await page.goto( singlePost.link );

			await expect(
				page.getByText( 'First panel content' )
			).toBeVisible();
			await expect(
				page.getByText( 'Second panel content' )
			).toHaveCount( 0 );
			await expect( page.getByRole( 'tablist' ) ).toHaveCount( 0 );
			await expect( page.getByRole( 'tab' ) ).toHaveCount( 0 );
			await expect( page.getByRole( 'tabpanel' ) ).toHaveCount( 0 );
			await expect(
				page.locator( '.wp-block-blockparty-tabs' )
			).toHaveClass( /is-single-tab/ );
			expect( errors ).toEqual( [] );
		} );

		test( 'keeps the tab list in the editor', async ( { admin, page } ) => {
			await admin.editPost( singlePost.id );
			await page.waitForFunction(
				() =>
					window.wp?.data?.select( 'core/block-editor' )?.getBlocks()
						.length > 0
			);

			const state = await page.evaluate( () => {
				const store = window.wp.data.select( 'core/block-editor' );
				const ids = store.getClientIdsWithDescendants();
				return {
					invalid: ids.filter(
						( id ) => false === store.getBlock( id )?.isValid
					).length,
					navItems: ids.filter(
						( id ) =>
							'blockparty/tabs-nav-item' ===
							store.getBlockName( id )
					).length,
				};
			} );
			expect( state ).toEqual( { invalid: 0, navItems: 1 } );
		} );
	} );

	test( 'hides tab list items from assistive technologies', async ( {
		page,
	} ) => {
		await page.goto( post.link );

		const items = page.locator(
			'.wp-block-blockparty-tabs-nav > .wp-block-blockparty-tabs-nav-item'
		);
		await expect( items ).toHaveCount( 3 );
		for ( let i = 0; i < 3; i += 1 ) {
			await expect( items.nth( i ) ).toHaveAttribute(
				'role',
				'presentation'
			);
		}
		// The tabs are now direct children of the tablist for assistive technologies.
		await expect(
			page.getByRole( 'tablist' ).getByRole( 'tab' )
		).toHaveCount( 3 );
	} );

	test( 'saved markup stays valid in the editor', async ( {
		admin,
		page,
	} ) => {
		await admin.editPost( post.id );
		await page.waitForFunction(
			() =>
				window.wp?.data?.select( 'core/block-editor' )?.getBlocks()
					.length > 0
		);

		const invalidBlocks = await page.evaluate( () => {
			const store = window.wp.data.select( 'core/block-editor' );
			return store
				.getClientIdsWithDescendants()
				.filter( ( id ) => false === store.getBlock( id )?.isValid )
				.map( ( id ) => store.getBlockName( id ) );
		} );
		expect( invalidBlocks ).toEqual( [] );
	} );

	test.describe( 'sidebar layout', () => {
		let sidebarPost;

		test.beforeEach( async ( { requestUtils } ) => {
			sidebarPost = await requestUtils.createPost( {
				title: 'Blockparty Tabs sidebar E2E',
				content: TABS_MARKUP.replace(
					'<!-- wp:blockparty/tabs -->',
					'<!-- wp:blockparty/tabs {"mode":"sidebar-left"} -->'
				).replace( 'has-align-top-left', 'has-align-sidebar-left' ),
				status: 'publish',
			} );
		} );

		test.afterEach( async ( { requestUtils } ) => {
			if ( sidebarPost?.id ) {
				await requestUtils.rest( {
					method: 'DELETE',
					path: `/wp/v2/posts/${ sidebarPost.id }`,
					params: { force: true },
				} );
			}
		} );

		test( 'is vertical on desktop and handles Up / Down', async ( {
			page,
		} ) => {
			await page.setViewportSize( { width: 1280, height: 900 } );
			await page.goto( sidebarPost.link );

			await expect( page.getByRole( 'tablist' ) ).toHaveAttribute(
				'aria-orientation',
				'vertical'
			);

			const tabs = page.getByRole( 'tab' );
			await tabs.nth( 0 ).press( 'ArrowDown' );
			await expect( tabs.nth( 1 ) ).toHaveAttribute(
				'aria-selected',
				'true'
			);
			await expect( tabs.nth( 1 ) ).toBeFocused();
			await expect(
				page.getByText( 'Second panel content' )
			).toBeVisible();

			await tabs.nth( 1 ).press( 'ArrowUp' );
			await expect( tabs.nth( 0 ) ).toHaveAttribute(
				'aria-selected',
				'true'
			);
		} );

		test( 'sets the orientation on the legacy wrapper tablist', async ( {
			page,
			requestUtils,
		} ) => {
			// Markup saved before 2.0: role="tablist" on the wrapper, not on the list.
			const legacy = await requestUtils.createPost( {
				title: 'Blockparty Tabs legacy sidebar E2E',
				content: TABS_MARKUP.replace(
					'<!-- wp:blockparty/tabs -->',
					'<!-- wp:blockparty/tabs {"mode":"sidebar-left"} -->'
				)
					.replace(
						'<div class="wp-block-blockparty-tabs has-align-top-left">',
						'<div class="wp-block-blockparty-tabs has-align-sidebar-left" role="tablist">'
					)
					.replace(
						'<ul class="wp-block-blockparty-tabs-nav" role="tablist">',
						'<ul class="wp-block-blockparty-tabs-nav">'
					),
				status: 'publish',
			} );

			try {
				await page.setViewportSize( { width: 1280, height: 900 } );
				await page.goto( legacy.link );

				await expect(
					page.locator( '.wp-block-blockparty-tabs' )
				).toHaveAttribute( 'aria-orientation', 'vertical' );

				const tabs = page.getByRole( 'tab' );
				await tabs.nth( 0 ).press( 'ArrowDown' );
				await expect( tabs.nth( 1 ) ).toHaveAttribute(
					'aria-selected',
					'true'
				);
			} finally {
				await requestUtils.rest( {
					method: 'DELETE',
					path: `/wp/v2/posts/${ legacy.id }`,
					params: { force: true },
				} );
			}
		} );

		test( 'does not apply its orientation to a nested tabs block when it has a single tab', async ( {
			page,
			requestUtils,
		} ) => {
			const outer = `<!-- wp:blockparty/tabs {"mode":"sidebar-left"} -->
<div class="wp-block-blockparty-tabs has-align-sidebar-left"><!-- wp:blockparty/tabs-nav -->
<ul class="wp-block-blockparty-tabs-nav" role="tablist"><!-- wp:blockparty/tabs-nav-item {"label":"Outer tab","linkId":"block-tab-outer-0","panelId":"block-panel-outer-0","index":0} -->
<li class="wp-block-blockparty-tabs-nav-item is-active"><a id="block-tab-outer-0" role="tab" aria-controls="block-panel-outer-0" aria-selected="true" class="wp-block-blockparty-tabs-nav-link" href="#block-tab-outer-0"><span>Outer tab</span></a></li>
<!-- /wp:blockparty/tabs-nav-item --></ul>
<!-- /wp:blockparty/tabs-nav -->

<!-- wp:blockparty/tabs-panels -->
<section class="wp-block-blockparty-tabs-panels"><!-- wp:blockparty/tabs-panel-item {"panelId":"block-panel-outer-0","linkId":"block-tab-outer-0","index":0} -->
<div role="tabpanel" tabindex="0" class="wp-block-blockparty-tabs-panel-item is-active" id="block-panel-outer-0" aria-labelledby="block-tab-outer-0"><div class="wp-block-blockparty-tabs-panel-item__inner">${ TABS_MARKUP }</div></div>
<!-- /wp:blockparty/tabs-panel-item --></section>
<!-- /wp:blockparty/tabs-panels --></div>
<!-- /wp:blockparty/tabs -->`;
			const nested = await requestUtils.createPost( {
				title: 'Blockparty Tabs nested E2E',
				content: outer,
				status: 'publish',
			} );

			try {
				await page.setViewportSize( { width: 1280, height: 900 } );
				await page.goto( nested.link );

				// The outer tab list is not rendered: only the nested one remains.
				const tablist = page.getByRole( 'tablist' );
				await expect( tablist ).toHaveCount( 1 );
				await expect( tablist ).not.toHaveAttribute(
					'aria-orientation',
					/.*/
				);

				const tabs = page.getByRole( 'tab' );
				await tabs.nth( 0 ).press( 'ArrowDown' );
				await expect( tabs.nth( 0 ) ).toHaveAttribute(
					'aria-selected',
					'true'
				);
				await tabs.nth( 0 ).press( 'ArrowRight' );
				await expect( tabs.nth( 1 ) ).toHaveAttribute(
					'aria-selected',
					'true'
				);
			} finally {
				await requestUtils.rest( {
					method: 'DELETE',
					path: `/wp/v2/posts/${ nested.id }`,
					params: { force: true },
				} );
			}
		} );

		test( 'stays horizontal on mobile', async ( { page } ) => {
			await page.setViewportSize( { width: 600, height: 900 } );
			await page.goto( sidebarPost.link );

			await expect( page.getByRole( 'tablist' ) ).not.toHaveAttribute(
				'aria-orientation',
				/.*/
			);

			const tabs = page.getByRole( 'tab' );
			await tabs.nth( 0 ).press( 'ArrowDown' );
			await expect( tabs.nth( 0 ) ).toHaveAttribute(
				'aria-selected',
				'true'
			);
		} );
	} );
} );
