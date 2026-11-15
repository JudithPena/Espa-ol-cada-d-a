"""Send one papa card only to the configured author's private chat."""
import os
from pathlib import Path

from espanol.config import ROOT, load_settings
from espanol.mywords import PAPA_FOLDER, load_deck, render_card
from espanol.telegram import TelegramAPI


SAMPLES = ()


def main():
    settings = load_settings()
    chat = os.environ.get('TELEGRAM_REVIEW_CHAT_ID', '').strip()
    if not chat or int(chat) <= 0:
        raise RuntimeError('Нужен TELEGRAM_REVIEW_CHAT_ID личного чата автора')
    api = TelegramAPI(settings.token)
    words = load_deck(settings.content_dir, PAPA_FOLDER)
    if SAMPLES:
        deck = {w.word: w for w in words}
        selected = [deck[name] for name in SAMPLES]
    else:
        selected = [words[0]]
    for word in selected:
        if word.image:
            with Path(word.image).open('rb') as image:
                api.call('sendPhoto', {'chat_id': chat},
                         files={'photo': ('card.png', image, 'image/png')})
        api.send_message(chat, render_card(word))
    print(f'Карточки папы отправлены в личный чат автора ({len(selected)} шт.).')


if __name__ == '__main__':
    main()
