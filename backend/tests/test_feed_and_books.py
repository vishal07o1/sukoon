def test_meta(client):
    meta = client.get("/api/meta").json()
    assert {t["id"] for t in meta["traditions"]} == {"hindu", "sikh", "islam", "christian", "jain", "buddhist"}


def test_feed_only_my_traditions_and_language(client, make_user):
    _, _, headers = make_user(traditions=["sikh"], language="hi")
    items = client.get("/api/feed?limit=50", headers=headers).json()
    assert items, "feed should not be empty"
    assert {i["tradition"] for i in items} == {"sikh"}
    assert all(i["language"] == "hi" for i in items)


def test_feed_all_traditions_when_none_chosen(client, make_user):
    _, _, headers = make_user()
    items = client.get("/api/feed?limit=50", headers=headers).json()
    assert len({i["tradition"] for i in items}) == 6


def test_feed_exclude_and_explain(client, make_user):
    _, _, headers = make_user()
    first = client.get("/api/feed?limit=5&explain=true", headers=headers).json()
    assert "total" in first[0]["score"]
    ids = ",".join(i["id"] for i in first)
    second = client.get(f"/api/feed?limit=5&exclude={ids}", headers=headers).json()
    assert not {i["id"] for i in first} & {i["id"] for i in second}


def test_likes_change_ranking(client, make_user):
    _, _, headers = make_user()
    stories = [i for i in client.get("/api/feed?limit=50", headers=headers).json() if i["genre"] == "story"]
    for s in stories[:3]:
        assert client.post(f"/api/feed/{s['id']}/interact", headers=headers, json={"kind": "like"}).json() == {"liked": True}
    ranked = client.get("/api/feed?limit=50&explain=true", headers=headers).json()
    story_score = next(i for i in ranked if i["genre"] == "story")["score"]["genre"]
    assert story_score > 0

    liked = client.get("/api/feed/liked", headers=headers).json()
    assert len(liked) == 3
    # tapping like again un-likes
    r = client.post(f"/api/feed/{stories[0]['id']}/interact", headers=headers, json={"kind": "like"})
    assert r.json() == {"liked": False}


def test_viewed_items_are_pushed_down(client, make_user):
    _, _, headers = make_user(traditions=["hindu"])
    feed = client.get("/api/feed?limit=50&explain=true", headers=headers).json()
    top = feed[0]["id"]
    client.post(f"/api/feed/{top}/interact", headers=headers, json={"kind": "view"})
    feed2 = client.get("/api/feed?limit=50&explain=true", headers=headers).json()
    assert feed2[-1]["id"] == top or next(i for i in feed2 if i["id"] == top)["score"]["seen_recently"] < 0


def test_books_and_reading_progress(client, make_user):
    _, _, headers = make_user(traditions=["buddhist"], language="hi")
    books = client.get("/api/books", headers=headers).json()
    assert [b["tradition"] for b in books] == ["buddhist"]
    book = books[0]
    assert book["last_read_chapter"] is None

    ch = client.get(f"/api/books/{book['id']}/chapters/2", headers=headers).json()
    assert ch["number"] == 2 and ch["language"] == "hi" and ch["total_chapters"] == 3

    books = client.get("/api/books", headers=headers).json()
    assert books[0]["last_read_chapter"] == 2
    assert client.get(f"/api/books/{book['id']}/chapters/99", headers=headers).status_code == 404
