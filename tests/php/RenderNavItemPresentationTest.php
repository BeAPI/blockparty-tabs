<?php
/**
 * Tests for the presentation role added to tab list items on render.
 *
 * @package Blockparty\Tabs
 */

namespace Blockparty\Tabs\Tests;

use WP_UnitTestCase;
use function Blockparty\Tabs\render_nav_item_presentation;

/**
 * @covers ::Blockparty\Tabs\render_nav_item_presentation
 */
class RenderNavItemPresentationTest extends WP_UnitTestCase {

	/**
	 * Saved markup of a nav item, as produced by save().
	 */
	private const NAV_ITEM = '<!-- wp:blockparty/tabs-nav-item {"label":"Tab","linkId":"block-tab-0-0","panelId":"block-panel-0-0","index":0} --><li class="wp-block-blockparty-tabs-nav-item is-active"><a id="block-tab-0-0" role="tab" aria-controls="block-panel-0-0" aria-selected="true" class="wp-block-blockparty-tabs-nav-link" href="#block-tab-0-0"><span>Tab</span></a></li><!-- /wp:blockparty/tabs-nav-item -->';

	/**
	 * @return void
	 */
	public function test_adds_presentation_role_on_list_item(): void {
		$html = render_nav_item_presentation( '<li class="item"><a role="tab" href="#t">Tab</a></li>' );

		$this->assertSame( '<li role="presentation" class="item"><a role="tab" href="#t">Tab</a></li>', $html );
	}

	/**
	 * @return void
	 */
	public function test_keeps_an_existing_role(): void {
		$html = '<li role="none" class="item"><a role="tab" href="#t">Tab</a></li>';

		$this->assertSame( $html, render_nav_item_presentation( $html ) );
	}

	/**
	 * @return void
	 */
	public function test_leaves_markup_without_list_item_untouched(): void {
		$this->assertSame( '', render_nav_item_presentation( '' ) );
		$this->assertSame( '<span>Tab</span>', render_nav_item_presentation( '<span>Tab</span>' ) );
	}

	/**
	 * @return void
	 */
	public function test_saved_nav_item_renders_with_presentation_role(): void {
		$html = do_blocks( self::NAV_ITEM );

		$processor = new \WP_HTML_Tag_Processor( $html );
		$this->assertTrue( $processor->next_tag( 'li' ) );
		$this->assertSame( 'presentation', $processor->get_attribute( 'role' ) );
		$this->assertTrue( $processor->next_tag( 'a' ) );
		$this->assertSame( 'tab', $processor->get_attribute( 'role' ) );
	}
}
