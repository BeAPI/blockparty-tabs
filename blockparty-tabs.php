<?php
/**
 * Plugin Name:       Blockparty Tabs
 * Description:       Accessible Tabs block for WordPress gutenberg.
 * Requires at least: 6.4
 * Requires PHP:      8.1
 * Version:           2.1.1
 * Author:            Be API Technical team
 * Author URI:        https://beapi.fr
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       blockparty-tabs
 */

namespace Blockparty\Tabs;

use Blockparty\Tabs\Cli\MigrateFromTabsBlockCommand;

if ( is_readable( __DIR__ . '/vendor/autoload.php' ) ) {
	include_once __DIR__ . '/vendor/autoload.php';
}

define( 'BLOCKPARTY_TABS_VERSION', '2.1.1' );
define( 'BLOCKPARTY_TABS_URL', plugin_dir_url( __FILE__ ) );
define( 'BLOCKPARTY_TABS_DIR', plugin_dir_path( __FILE__ ) );
define( 'BLOCKPARTY_TABS_PLUGIN_BASENAME', plugin_basename( __FILE__ ) );

function init(): void {
	register_block_type( __DIR__ . '/build/blockparty-tabs' );
	register_block_type( __DIR__ . '/build/blockparty-tabs-nav' );
	register_block_type( __DIR__ . '/build/blockparty-tabs-nav-item' );
	register_block_type( __DIR__ . '/build/blockparty-tabs-panels' );
	register_block_type( __DIR__ . '/build/blockparty-tabs-panel-item' );

	do_action( 'blockparty_tabs_init' );
}

add_action( 'init', __NAMESPACE__ . '\\init' );

/**
 * Front: hides the list item wrapping each tab from assistive technologies.
 *
 * In a tablist, tabs must be direct children in the accessibility tree; the
 * implicit listitem role of the `<li>` sits in between. Adding the role at
 * render time leaves the saved markup unchanged, so existing content keeps
 * validating in the editor and gets the fix without being saved again.
 *
 * @param string $block_content Rendered block.
 * @return string
 */
function render_nav_item_presentation( string $block_content ): string {
	$processor = new \WP_HTML_Tag_Processor( $block_content );
	if ( ! $processor->next_tag( 'li' ) || null !== $processor->get_attribute( 'role' ) ) {
		return $block_content;
	}

	$processor->set_attribute( 'role', 'presentation' );

	return $processor->get_updated_html();
}

add_filter( 'render_block_blockparty/tabs-nav-item', __NAMESPACE__ . '\\render_nav_item_presentation' );

/**
 * Default icon blocks allowed inside tab nav items.
 *
 * `core/icon` ships in WordPress 7.0+. Legacy Blockparty / BeAPI icon blocks
 * remain in the default list so icons keep working on the required 6.4+ range
 * whenever those plugins are active. The editor keeps only registered names.
 */
const BLOCKPARTY_TABS_DEFAULT_ICON_BLOCKS = [
	'core/icon',
	'blockparty/icon',
	'beapi/icon-block',
];

/**
 * Returns the icon block names allowed inside tab nav items.
 *
 * @return string[] Block names (e.g. `core/icon`).
 */
function get_allowed_icon_blocks(): array {
	/**
	 * Filters the icon block types allowed inside tab nav items.
	 *
	 * Defaults prefer `core/icon` (WordPress 7.0+) and include
	 * `blockparty/icon` / `beapi/icon-block` for older installs. Example —
	 * allow only the native icon block:
	 *
	 *     add_filter(
	 *         'blockparty_tabs_allowed_icon_blocks',
	 *         static function (): array {
	 *             return [ 'core/icon' ];
	 *         }
	 *     );
	 *
	 * The first registered block in the list is used as the InnerBlocks
	 * template when enabling an icon on a tab.
	 *
	 * @param string[] $blocks Allowed block names.
	 */
	$blocks = apply_filters(
		'blockparty_tabs_allowed_icon_blocks',
		BLOCKPARTY_TABS_DEFAULT_ICON_BLOCKS
	);

	if ( ! is_array( $blocks ) ) {
		return BLOCKPARTY_TABS_DEFAULT_ICON_BLOCKS;
	}

	$sanitized = [];
	foreach ( $blocks as $block ) {
		if ( ! is_string( $block ) ) {
			continue;
		}

		$block = strtolower( trim( $block ) );
		if ( ! preg_match( '/^[a-z0-9-]+\/[a-z0-9-]+$/', $block ) ) {
			continue;
		}

		$sanitized[] = $block;
	}

	$sanitized = array_values( array_unique( $sanitized ) );

	return [] === $sanitized ? BLOCKPARTY_TABS_DEFAULT_ICON_BLOCKS : $sanitized;
}

/**
 * Passes editor settings (allowed icon blocks) to the nav-item script.
 */
function enqueue_editor_settings(): void {
	$handle = generate_block_asset_handle( 'blockparty/tabs-nav-item', 'editorScript' );

	if ( ! wp_script_is( $handle, 'registered' ) ) {
		return;
	}

	$settings = [
		'allowedIconBlocks' => get_allowed_icon_blocks(),
	];

	wp_add_inline_script(
		$handle,
		'window.blockpartyTabsSettings = ' . wp_json_encode( $settings ) . ';',
		'before'
	);
}

add_action( 'enqueue_block_editor_assets', __NAMESPACE__ . '\\enqueue_editor_settings' );

/**
 * Allow ARIA and tabindex attributes required by the saved tabs markup.
 *
 * Users without the `unfiltered_html` capability have post content filtered
 * through KSES. Without these allowlist entries, attributes emitted by
 * `save()` are stripped and the block fails validation on the next edit.
 *
 * @param array  $tags    Allowed HTML tags and attributes.
 * @param string $context Context for the allowed tags.
 * @return array
 */
function allow_attributes( $tags, $context ) {
	if ( 'post' !== $context ) {
		return $tags;
	}

	$tags['button']['aria-expanded'] = true;
	$tags['div']['tabindex']         = true;
	$tags['a']['aria-controls']      = true;
	$tags['a']['aria-selected']      = true;
	$tags['a']['tabindex']           = true;

	return $tags;
}

add_filter( 'wp_kses_allowed_html', __NAMESPACE__ . '\\allow_attributes', 10, 2 );

/**
 * Tells whether a container block (`blockparty/tabs-nav` or
 * `blockparty/tabs-panels`) holds exactly one item.
 *
 * @param array $block Parsed block.
 * @return bool
 */
function has_single_item( array $block ): bool {
	return isset( $block['innerBlocks'] ) && 1 === count( $block['innerBlocks'] );
}

/**
 * Front: drops the tab list when the tabs block holds a single tab.
 *
 * A tab list with one tab is useless and screen readers announce
 * "tab 1 of 1". The editor keeps the full markup so a second tab can be added.
 *
 * @param string $block_content Rendered block.
 * @param array  $block         Parsed block.
 * @return string
 */
function render_single_tab_nav( string $block_content, array $block ): string {
	return has_single_item( $block ) ? '' : $block_content;
}

add_filter( 'render_block_blockparty/tabs-nav', __NAMESPACE__ . '\\render_single_tab_nav', 10, 2 );

/**
 * Front: shows the only panel as plain content when the tabs block holds a
 * single tab, without the tabpanel semantics that would point to the removed tab.
 *
 * @param string $block_content Rendered block.
 * @param array  $block         Parsed block.
 * @return string
 */
function render_single_tab_panels( string $block_content, array $block ): string {
	if ( ! has_single_item( $block ) ) {
		return $block_content;
	}

	$processor = new \WP_HTML_Tag_Processor( $block_content );
	if ( ! $processor->next_tag( [ 'class_name' => 'wp-block-blockparty-tabs-panel-item' ] ) ) {
		return $block_content;
	}

	$processor->remove_attribute( 'role' );
	$processor->remove_attribute( 'tabindex' );
	$processor->remove_attribute( 'aria-labelledby' );
	$processor->remove_class( 'is-hidden' );
	$processor->add_class( 'is-active' );

	return $processor->get_updated_html();
}

add_filter( 'render_block_blockparty/tabs-panels', __NAMESPACE__ . '\\render_single_tab_panels', 10, 2 );

/**
 * Front: flags the tabs block holding a single tab, for styles and scripts.
 *
 * Also drops the tablist role and label that 1.x markup put on the wrapper.
 *
 * @param string $block_content Rendered block.
 * @param array  $block         Parsed block.
 * @return string
 */
function render_single_tab_wrapper( string $block_content, array $block ): string {
	$nav = $block['innerBlocks'][0] ?? [];
	if ( 'blockparty/tabs-nav' !== ( $nav['blockName'] ?? '' ) || ! has_single_item( $nav ) ) {
		return $block_content;
	}

	$processor = new \WP_HTML_Tag_Processor( $block_content );
	if ( ! $processor->next_tag() ) {
		return $block_content;
	}

	$processor->add_class( 'is-single-tab' );
	if ( 'tablist' === $processor->get_attribute( 'role' ) ) {
		$processor->remove_attribute( 'role' );
		$processor->remove_attribute( 'aria-label' );
	}

	return $processor->get_updated_html();
}

add_filter( 'render_block_blockparty/tabs', __NAMESPACE__ . '\\render_single_tab_wrapper', 10, 2 );

/**
 * Polyfill the `react-jsx-runtime` script for WordPress versions before 6.6.
 *
 * Built editor assets from modern `@wordpress/scripts` depend on this handle.
 * Without it, block editor scripts do not load and blocks never register in JS.
 *
 * @param \WP_Scripts $scripts WP_Scripts instance.
 */
function register_react_jsx_runtime( $scripts ): void {
	if ( isset( $scripts->registered['react-jsx-runtime'] ) ) {
		return;
	}

	$asset = BLOCKPARTY_TABS_DIR . 'build/react-jsx-runtime.js';
	if ( ! is_readable( $asset ) ) {
		return;
	}

	$scripts->add(
		'react-jsx-runtime',
		BLOCKPARTY_TABS_URL . 'build/react-jsx-runtime.js',
		[ 'react' ],
		BLOCKPARTY_TABS_VERSION
	);
}

add_action( 'wp_default_scripts', __NAMESPACE__ . '\\register_react_jsx_runtime' );

if ( defined( 'WP_CLI' ) && WP_CLI && class_exists( MigrateFromTabsBlockCommand::class ) ) {
	\WP_CLI::add_command( 'blockparty-tabs migrate-from-tabs-block', MigrateFromTabsBlockCommand::class );
}
