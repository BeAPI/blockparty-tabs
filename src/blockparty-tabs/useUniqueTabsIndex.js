import { useSelect } from '@wordpress/data';

const TABS_BLOCK_NAME = 'blockparty/tabs';

/**
 * Returns the tabsIndex a blockparty/tabs block should use so that its tab and
 * panel IDs are unique in the editor.
 *
 * The legacy value (position of the block in its parent) is kept whenever it is
 * unique, so the IDs of existing content do not change. Only a block whose
 * legacy value is already taken by an earlier tabs block, in document order,
 * gets a new value after the highest legacy one: two tabs blocks in different
 * parents no longer share `block-tab-0-0`.
 *
 * @param {string} clientId Client ID of the blockparty/tabs block.
 * @return {number} Index to store in the tabsIndex attribute.
 */
export default function useUniqueTabsIndex( clientId ) {
	return useSelect(
		( select ) => {
			const store = select( 'core/block-editor' );
			const legacyIndex = store.getBlockIndex( clientId );
			// getBlocksByName ships in WordPress 6.5, the plugin supports 6.4.
			const getBlocksByName =
				store.getBlocksByName ||
				store.__experimentalGetGlobalBlocksByName;
			if ( typeof getBlocksByName !== 'function' ) {
				return legacyIndex;
			}

			const tabsBlocks = getBlocksByName( TABS_BLOCK_NAME );
			const legacyIndexes = tabsBlocks.map( ( id ) =>
				store.getBlockIndex( id )
			);
			let nextFreeIndex = Math.max( ...legacyIndexes ) + 1;
			const used = new Set();

			for ( let i = 0; i < tabsBlocks.length; i += 1 ) {
				let index = legacyIndexes[ i ];
				if ( used.has( index ) ) {
					index = nextFreeIndex;
					nextFreeIndex += 1;
				}
				used.add( index );

				if ( tabsBlocks[ i ] === clientId ) {
					return index;
				}
			}

			// Block not found by name (should not happen): legacy behaviour.
			return legacyIndex;
		},
		[ clientId ]
	);
}
