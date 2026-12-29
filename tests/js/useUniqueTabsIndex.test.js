/**
 * Internal dependencies
 */
import useUniqueTabsIndex from '../../src/blockparty-tabs/useUniqueTabsIndex';

let mockStore;

jest.mock( '@wordpress/data', () => ( {
	useSelect: ( mapSelect ) => mapSelect( () => mockStore ),
} ) );

/**
 * Builds a fake block-editor store.
 *
 * @param {Object<string, number>} tabsBlocks Tabs clientIds, in document order, with their position in their parent.
 * @param {boolean}                legacyApi  Expose only __experimentalGetGlobalBlocksByName (WordPress 6.4).
 * @return {Object} Store selectors.
 */
const createStore = ( tabsBlocks, legacyApi = false ) => {
	const getByName = () => Object.keys( tabsBlocks );
	return {
		getBlockIndex: ( clientId ) => tabsBlocks[ clientId ],
		...( legacyApi
			? { __experimentalGetGlobalBlocksByName: getByName }
			: { getBlocksByName: getByName } ),
	};
};

describe( 'useUniqueTabsIndex', () => {
	it( 'keeps the legacy index when it is unique', () => {
		mockStore = createStore( { a: 0, b: 3, c: 1 } );

		expect( useUniqueTabsIndex( 'a' ) ).toBe( 0 );
		expect( useUniqueTabsIndex( 'b' ) ).toBe( 3 );
		expect( useUniqueTabsIndex( 'c' ) ).toBe( 1 );
	} );

	it( 'gives a new index only to later duplicates', () => {
		// a and b are both first in their parent, as in a post with two groups.
		mockStore = createStore( { a: 0, b: 0, c: 1, d: 0 } );

		expect( useUniqueTabsIndex( 'a' ) ).toBe( 0 );
		expect( useUniqueTabsIndex( 'b' ) ).toBe( 2 );
		expect( useUniqueTabsIndex( 'c' ) ).toBe( 1 );
		expect( useUniqueTabsIndex( 'd' ) ).toBe( 3 );
	} );

	it( 'works with the WordPress 6.4 selector', () => {
		mockStore = createStore( { a: 0, b: 0 }, true );

		expect( useUniqueTabsIndex( 'b' ) ).toBe( 1 );
	} );

	it( 'falls back to the legacy index without a by-name selector', () => {
		mockStore = { getBlockIndex: () => 4 };

		expect( useUniqueTabsIndex( 'a' ) ).toBe( 4 );
	} );
} );
