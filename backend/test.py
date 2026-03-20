from app.ml.model import get_classifier

clf = get_classifier()

print(clf.predict("python tutorial for beginners"))
print(clf.predict("crazy gaming highlights"))
print(clf.predict("cricket highlights"))
print(clf.predict("learning cricket"))
print(clf.predict("score 100runs in 35balls"))
print(clf.predict("football"))
print(clf.predict("freefire gameplay"))