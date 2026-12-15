import unittest
from game.engine import Game, GameError, ELEMENTS, BOMB, CARD_COUNTS


class GameEngineTests(unittest.TestCase):
    def test_deck_configuration_and_initial_hands(self):
        game = Game.new(3, seed=10)
        self.assertEqual(sum(CARD_COUNTS.values()), 40)
        self.assertEqual(CARD_COUNTS, {"火": 9, "水": 9, "風": 9, "土": 9, BOMB: 4})
        self.assertEqual([len(p.hand) for p in game.players], [3, 3, 3])
        self.assertNotIn(BOMB, [card for player in game.players for card in player.hand])
        self.assertEqual(len(game.deck) + sum(map(lambda p: len(p.hand), game.players)), 40)

    def test_player_count_validation(self):
        for count in (0, 2, 5):
            with self.subTest(count=count), self.assertRaises(GameError):
                Game.new(count)

    def test_normal_draw_discard_cycle(self):
        game = Game.new(3, seed=12)
        game.deck = ["火"]
        game.discard = []
        game.act("draw")
        self.assertEqual(game.phase, "discard")
        self.assertEqual(len(game.players[0].hand), 4)
        game.act("discard", {"card_index": 0})
        self.assertEqual(game.phase, "draw")
        self.assertEqual(len(game.players[0].hand), 3)
        self.assertEqual(game.current, 1)

    def test_win_after_draw(self):
        game = Game.new(3, seed=5)
        game.players[0].hand = ["火", "火", "水"]
        game.deck = ["火"]
        game.discard = []
        game.act("draw")
        self.assertEqual(game.phase, "won")
        self.assertEqual(game.winner, 0)
        self.assertEqual(game.winner_element, "火")

    def test_win_after_discard(self):
        game = Game.new(3, seed=5)
        game.players[0].hand = ["火", "火", "火", "水"]
        game.phase = "discard"
        game.act("discard", {"card_index": 3})
        self.assertEqual(game.phase, "won")
        self.assertEqual(game.winner, 0)

    def test_bomb_flow_hands_and_turn(self):
        game = Game.new(3, seed=1)
        game.players[0].hand = ["火", "水", "風"]
        game.players[1].hand = ["土", "土", "風"]
        game.players[2].hand = ["水", "風", "土"]
        game.deck = ["風", "土", "風", "水", "火", BOMB]
        game.discard = []
        game.act("draw")
        self.assertEqual(game.phase, "slap")
        self.assertEqual(game.deck.count(BOMB), 1)
        game.act("slap", {"player_index": 1})
        self.assertEqual(game.phase, "recipient_discard")
        self.assertEqual(len(game.players[0].hand), 2)
        self.assertEqual(len(game.players[1].hand), 4)
        game.act("discard", {"card_index": 0})
        self.assertEqual(game.phase, "recipient_extra_draw")
        self.assertEqual(len(game.players[0].hand), 3)
        self.assertEqual(len(game.players[1].hand), 3)
        game.act("recipient_extra_draw")
        self.assertEqual(game.phase, "recipient_extra_discard")
        self.assertEqual(len(game.players[1].hand), 4)
        game.act("discard", {"card_index": 0})
        self.assertEqual(game.phase, "draw")
        self.assertEqual(len(game.players[0].hand), 3)
        self.assertEqual(len(game.players[1].hand), 3)
        self.assertEqual(game.current, 2)

    def test_win_immediately_after_bomb_card_transfer(self):
        game = Game.new(3, seed=3)
        game.players[0].hand = ["火", "火", "水"]
        game.players[1].hand = ["火", "火", "風"]
        game.phase = "slap"
        game.bomber = 0
        game.rng.choice = lambda values: values[0]
        result = game.act("slap", {"player_index": 1})
        self.assertEqual(result, "winner")
        self.assertEqual(game.phase, "won")
        self.assertEqual(game.winner, 1)
        self.assertEqual(game.winner_element, "火")

    def test_reject_invalid_slapper(self):
        game = Game.new(3, seed=3)
        game.phase = "slap"
        game.bomber = 0
        with self.assertRaises(GameError):
            game.act("slap", {"player_index": 0})

    def test_reject_discard_out_of_range(self):
        game = Game.new(3, seed=3)
        game.phase = "discard"
        with self.assertRaises(GameError):
            game.act("discard", {"card_index": 99})

    def test_initial_hands_never_start_with_three_same_elements(self):
        # 多組隨機種子驗證：起手牌仍隨機，但任何玩家都不能直接集滿三張。
        for seed in range(500):
            game = Game.new(3 if seed % 2 == 0 else 4, seed=seed)
            self.assertEqual(game.phase, "draw")
            for player in game.players:
                self.assertEqual(len(player.hand), 3)
                self.assertNotEqual(len(set(player.hand)), 1)
                self.assertNotIn(BOMB, player.hand)

    def test_initial_deal_preserves_all_cards(self):
        game = Game.new(4, seed=1234)
        all_cards = game.deck + game.discard + [card for player in game.players for card in player.hand]
        self.assertEqual(len(all_cards), sum(CARD_COUNTS.values()))
        for card, count in CARD_COUNTS.items():
            self.assertEqual(all_cards.count(card), count)

    def test_empty_deck_and_discard_ends_game(self):
        game = Game.new(3, seed=5)
        game.deck = []
        game.discard = []
        self.assertEqual(game.act("draw"), "deck_empty")
        self.assertEqual(game.phase, "over")

    def test_all_bomb_replacement_does_not_loop_forever(self):
        game = Game.new(3, seed=4)
        game.deck = [BOMB, BOMB]
        game.discard = []
        self.assertIsNone(game._draw_non_bomb("測試補牌"))

    def test_all_bomb_deck_can_recycle_element_discard(self):
        game = Game.new(3, seed=4)
        game.deck = [BOMB, BOMB]
        game.discard = ["火"]
        self.assertEqual(game._draw_non_bomb("測試補牌"), "火")
        self.assertEqual(game.discard, [])


if __name__ == "__main__":
    unittest.main()
