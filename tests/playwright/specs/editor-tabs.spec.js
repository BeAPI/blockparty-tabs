/**
 * WordPress dependencies
 */
import { test, expect } from '../utils/fixtures';

/**
 * Resolve the block editor content root.
 *
 * WordPress 6.4+ uses an iframed canvas (`editor-canvas`). Detect the canvas
 * mode explicitly: `FrameLocator.or()` is unreliable when the iframe is absent.
 *
 * @param {import('@playwright/test').Page} page
 */
const getEditorCanvas = async ( page ) => {
	const iframe = page.locator( 'iframe[name="editor-canvas"]' );
	const hasIframe = await iframe
		.waitFor( { state: 'attached', timeout: 3_000 } )
		.then( () => true )
		.catch( () => false );

	if ( hasIframe ) {
		return page.frameLocator( 'iframe[name="editor-canvas"]' );
	}

	return page.locator( 'body' );
};

test.describe( 'Blockparty Tabs editor', () => {
	test.beforeEach( async ( { admin } ) => {
		await admin.createNewPost();
	} );

	test( 'inserts the Tabs block from the inserter', async ( {
		editor,
		page,
	} ) => {
		await editor.insertBlock( { name: 'blockparty/tabs' } );

		const canvas = await getEditorCanvas( page );
		const tabsRoot = canvas.locator( '.wp-block-blockparty-tabs' );
		await expect( tabsRoot ).toBeVisible( { timeout: 10_000 } );

		// Default template ships with three nav items and three panels.
		await expect(
			canvas.locator( '.wp-block-blockparty-tabs-nav-item' )
		).toHaveCount( 3 );
		await expect(
			canvas.locator( '.wp-block-blockparty-tabs-panel-item' )
		).toHaveCount( 3 );

		await editor.saveDraft();
		await expect(
			page.getByRole( 'button', { name: 'Saved' } )
		).toBeVisible( { timeout: 15_000 } );
	} );

	test( 'gives unique tab IDs to tabs blocks in different parents', async ( {
		editor,
		page,
	} ) => {
		// Both tabs blocks are first in their parent: legacy index 0 for each.
		await editor.insertBlock( { name: 'blockparty/tabs' } );
		await editor.insertBlock( {
			name: 'core/group',
			innerBlocks: [ { name: 'blockparty/tabs' } ],
		} );

		const canvas = await getEditorCanvas( page );
		await expect(
			canvas.locator( '.wp-block-blockparty-tabs' )
		).toHaveCount( 2, { timeout: 10_000 } );

		const readIds = () =>
			page.evaluate( () => {
				const store = window.wp.data.select( 'core/block-editor' );
				return store
					.getClientIdsWithDescendants()
					.filter(
						( id ) =>
							'blockparty/tabs-nav-item' ===
								store.getBlockName( id ) ||
							'blockparty/tabs-panel-item' ===
								store.getBlockName( id )
					)
					.map( ( id ) => {
						const attributes = store.getBlockAttributes( id );
						return 'blockparty/tabs-nav-item' ===
							store.getBlockName( id )
							? attributes.linkId
							: attributes.panelId;
					} );
			} );

		// Three nav items and three panels per tabs block, all with distinct IDs.
		await expect
			.poll( async () => {
				const ids = await readIds();
				return ids.length === 12 && new Set( ids ).size === 12;
			} )
			.toBe( true );

		const ids = await readIds();
		const linkIds = ids.filter( ( id ) => id.startsWith( 'block-tab-' ) );
		expect( new Set( linkIds ).size ).toBe( 6 );
		// The first tabs block keeps its legacy IDs.
		expect( linkIds ).toContain( 'block-tab-0-0' );
	} );
} );
