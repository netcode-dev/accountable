from app import config
from app.db import database_path, database_target


def test_defaults_with_nothing_set():
    assert config.database_url() is None
    assert config.setting("SUPABASE_URL") is None
    assert config.time_zone() == "UTC"
    assert database_target() == database_path()


def test_an_empty_value_counts_as_not_set(monkeypatch):
    for name in config.SETTINGS:
        monkeypatch.setenv(name, "")
    assert config.database_url() is None
    assert config.time_zone() == "UTC"


def test_a_supabase_url_uses_psycopg(monkeypatch):
    for scheme in ("postgresql", "postgres"):
        monkeypatch.setenv("DATABASE_URL", f"{scheme}://user:p@host:5432/postgres")
        assert database_target() == "postgresql+psycopg://user:p@host:5432/postgres"


def test_the_env_file_is_read_unless_turned_off(tmp_path, monkeypatch):
    file = tmp_path / ".env"
    file.write_text("TIME_ZONE=Europe/London\n")

    config.load_env_file()
    assert config.time_zone() == "UTC"

    monkeypatch.setenv(config.ENV_FILE, str(file))
    config.load_env_file()
    assert config.time_zone() == "Europe/London"
    monkeypatch.delenv("TIME_ZONE")


def test_turned_off_loads_nothing(monkeypatch):
    loaded = []
    monkeypatch.setattr(config, "load_dotenv", loaded.append)
    config.load_env_file()
    assert loaded == []
