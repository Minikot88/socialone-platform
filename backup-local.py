"""Create an integrity checked local SQLite backup."""
import argparse

from server import DB, ROOT
from socialone import create_backup


if __name__ == '__main__':
    argparse.ArgumentParser(description=__doc__).parse_args()
    print(create_backup(DB,ROOT / 'backups'))
