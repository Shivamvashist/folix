"""The list of characters. A function with `@avatar` in front builds one, at the origin, facing the camera."""

PEOPLE = {}


def avatar(function):
    PEOPLE[function.__name__] = function
    return function
