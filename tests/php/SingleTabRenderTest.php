<?php
/**
 * Tests for the front rendering of a tabs block holding a single tab.
 *
 * @package Blockparty\Tabs
 */

namespace Blockparty\Tabs\Tests;

use WP_UnitTestCase;

/**
 * @covers ::Blockparty\Tabs\render_single_tab_nav
 * @covers ::Blockparty\Tabs\render_single_tab_panels
 * @covers ::Blockparty\Tabs\render_single_tab_wrapper
 */
class SingleTabRenderTest extends WP_UnitTestCase {

	/**
	 * Builds the saved markup of a tabs block, as produced by save().
	 *
	 * @param int    $count   Number of tabs.
	 * @param string $wrapper Opening tag of the tabs wrapper.
	 * @param string $panel   Extra content of the first panel.
	 * @return string
	 */
	private function tabs_markup( int $count, string $wrapper = '<div class="wp-block-blockparty-tabs has-align-top-left">', string $panel = '' ): string {
		$nav    = '';
		$panels = '';
		for ( $i = 0; $i < $count; $i++ ) {
			$selected = 0 === $i;
			$nav     .= sprintf(
				'<!-- wp:blockparty/tabs-nav-item {"label":"Tab %1$d","linkId":"block-tab-0-%1$d","panelId":"block-panel-0-%1$d","index":%1$d} --><li class="wp-block-blockparty-tabs-nav-item%2$s"><a id="block-tab-0-%1$d" role="tab" aria-controls="block-panel-0-%1$d" aria-selected="%3$s"%4$s class="wp-block-blockparty-tabs-nav-link" href="#block-tab-0-%1$d"><span>Tab %1$d</span></a></li><!-- /wp:blockparty/tabs-nav-item -->',
				$i,
				$selected ? ' is-active' : '',
				$selected ? 'true' : 'false',
				$selected ? '' : ' tabindex="-1"'
			);
			$panels  .= sprintf(
				'<!-- wp:blockparty/tabs-panel-item {"linkId":"block-tab-0-%1$d","panelId":"block-panel-0-%1$d","index":%1$d} --><div role="tabpanel" tabindex="0" class="wp-block-blockparty-tabs-panel-item %2$s" id="block-panel-0-%1$d" aria-labelledby="block-tab-0-%1$d"><div class="wp-block-blockparty-tabs-panel-item__inner"><!-- wp:paragraph --><p>Content %1$d</p><!-- /wp:paragraph -->%3$s</div></div><!-- /wp:blockparty/tabs-panel-item -->',
				$i,
				$selected ? 'is-active' : 'is-hidden',
				$selected ? $panel : ''
			);
		}

		return '<!-- wp:blockparty/tabs -->' . $wrapper
			. '<!-- wp:blockparty/tabs-nav --><ul role="tablist" class="wp-block-blockparty-tabs-nav">' . $nav . '</ul><!-- /wp:blockparty/tabs-nav -->'
			. '<!-- wp:blockparty/tabs-panels --><section class="wp-block-blockparty-tabs-panels">' . $panels . '</section><!-- /wp:blockparty/tabs-panels -->'
			. '</div><!-- /wp:blockparty/tabs -->';
	}

	/**
	 * @return void
	 */
	public function test_single_tab_renders_its_content_only(): void {
		$html = do_blocks( $this->tabs_markup( 1 ) );

		$this->assertStringNotContainsString( 'wp-block-blockparty-tabs-nav', $html );
		$this->assertStringNotContainsString( 'role=', $html );
		$this->assertStringNotContainsString( 'aria-labelledby', $html );
		$this->assertStringNotContainsString( 'tabindex', $html );
		$this->assertStringNotContainsString( 'is-hidden', $html );
		$this->assertStringContainsString( 'Content 0', $html );

		$processor = new \WP_HTML_Tag_Processor( $html );
		$this->assertTrue( $processor->next_tag() );
		$this->assertTrue( $processor->has_class( 'is-single-tab' ) );
		$this->assertTrue( $processor->next_tag( [ 'class_name' => 'wp-block-blockparty-tabs-panel-item' ] ) );
		$this->assertTrue( $processor->has_class( 'is-active' ) );
		$this->assertSame( 'block-panel-0-0', $processor->get_attribute( 'id' ) );
	}

	/**
	 * @return void
	 */
	public function test_several_tabs_keep_the_tablist(): void {
		foreach ( [ 2, 3 ] as $count ) {
			$html = do_blocks( $this->tabs_markup( $count ) );

			$this->assertStringContainsString( 'role="tablist"', $html );
			$this->assertSame( $count, substr_count( $html, 'role="tab"' ) );
			$this->assertSame( $count, substr_count( $html, 'role="tabpanel"' ) );
			$this->assertStringNotContainsString( 'is-single-tab', $html );
		}
	}

	/**
	 * @return void
	 */
	public function test_single_tab_drops_the_legacy_tablist_role_on_the_wrapper(): void {
		$html = do_blocks( $this->tabs_markup( 1, '<div class="wp-block-blockparty-tabs has-align-top-left" aria-label="Title" role="tablist">' ) );

		$this->assertStringNotContainsString( 'role=', $html );
		$this->assertStringNotContainsString( 'aria-label', $html );
		$this->assertStringContainsString( 'is-single-tab', $html );
	}

	/**
	 * @return void
	 */
	public function test_nested_single_tab_does_not_change_the_parent_tabs(): void {
		$html = do_blocks( $this->tabs_markup( 2, '<div class="wp-block-blockparty-tabs has-align-top-left">', $this->tabs_markup( 1 ) ) );

		// Parent: 2 tabs and panels kept. Nested: tab list removed.
		$this->assertSame( 2, substr_count( $html, 'role="tab"' ) );
		$this->assertSame( 2, substr_count( $html, 'role="tabpanel"' ) );
		$this->assertSame( 1, substr_count( $html, 'is-single-tab' ) );

		$processor = new \WP_HTML_Tag_Processor( $html );
		$this->assertTrue( $processor->next_tag() );
		$this->assertFalse( $processor->has_class( 'is-single-tab' ) );
	}

	/**
	 * @return void
	 */
	public function test_wrapper_filter_ignores_unexpected_structure(): void {
		$block = [
			'blockName'   => 'blockparty/tabs',
			'innerBlocks' => [],
		];

		$this->assertSame( '<div></div>', \Blockparty\Tabs\render_single_tab_wrapper( '<div></div>', $block ) );
	}
}
