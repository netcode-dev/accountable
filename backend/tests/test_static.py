import pytest
from conftest import running


@pytest.fixture
def built(tmp_path, migrated_database):
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "index.html").write_text("the app")
    (dist / "assets" / "app.js").write_text("the script")
    (tmp_path / "secret.txt").write_text("not served")
    with running(frontend=dist) as client:
        # A signed-out browser loads the page before it has a token
        client.headers.pop("Authorization")
        yield client


@pytest.mark.parametrize("path", ["/", "/deals", "/contacts/7", "/nowhere"])
def test_page_addresses_return_the_app(built, path):
    assert built.get(path).text == "the app"


def test_built_files_are_served(built):
    assert built.get("/assets/app.js").text == "the script"


@pytest.mark.parametrize("path", ["/api/nowhere", "/api", "/api/deals/1/nothing"])
def test_unknown_api_paths_are_not_found(built, path):
    assert built.get(path).status_code == 404


@pytest.mark.parametrize(
    "path",
    ["/../secret.txt", "/%2e%2e/secret.txt", "/..%2fsecret.txt", "/assets/..%5c..%5csecret.txt"],
)
def test_no_file_outside_the_build_is_served(built, path):
    assert "not served" not in built.get(path).text


def test_render_host_name_is_allowed(monkeypatch, migrated_database):
    monkeypatch.setenv("RENDER_EXTERNAL_HOSTNAME", "accountable.onrender.com")
    with running() as client:
        host = {"Host": "accountable.onrender.com"}
        assert client.get("/api/health", headers=host).status_code == 200
