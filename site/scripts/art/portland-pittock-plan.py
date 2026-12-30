"""Lay out the Pittock walks in metres east and north of the mansion.
Called by portland-pittock-grounds.mjs. Requires Shapely 2.1 with GEOS 3.10+.
"""
import json
from pathlib import Path
from math import sin, cos, hypot, pi, floor
from random import Random
import shapely as sh
from shapely.geometry import Polygon, LineString, Point

survey = json.loads(Path(__file__).with_name('portland-pittock-survey.json').read_text())
paths = survey['paths']
rand = Random(1914)
def mix(a,b,t):
    return [x+(y-x)*t for x,y in zip(a,b)]

# Corner cutting retains both ends of each measured line. Offset only where
# returns and the plan of the house indicate a different alignment.
def curve(points, closed=False, passes=2):
    for _ in range(passes):
        mid = [mix(p,q,t) for p,q in zip(points,points[1:]+points[:int(closed)]) for t in (.24,.76)]
        points = mid if closed else [points[0], *mid, points[-1]]
    return points

def line(points):
    return LineString(curve(points)).simplify(.035)
def ribbon(points, radius):
    return line(points).buffer(radius, quad_segs=6)
def patch(points):
    return Polygon(curve(points, True)).simplify(.04)
def unite(*shapes):
    return sh.union_all(shapes)

service = paths['w113897000']
drive = paths['w546013306']
veranda = paths['w233466329']
# Across the porte cochere, then back to the east lawn. Keep the high
# side of the north turn inside the break in slope in the laser scan.
court = [[-71.6,6.18],[-64,2.8],[-57,0.1],*drive[13:1:-1],[-12.42,1.10],[-11.65,3.0],[-10.84,5.13],[-9.13,9.36],[-8,14]]
north = [[-8.9,11.75],[-7.45,15.3],[-4.3,18.25],[-.8,20],[3.9,21.1],[8.7,21.1],[14.4,20.1],
         [19.5,19.65],[24.4,20.05],[30.6,22.6],[36.6,25.95],[57.95,39.25],[61.6,41],[66,41.5],[69,41.4]]
low = [*service[:18],[62.5,14.45],[69.1,18],[73.2,20.5],[76.75,24.7],[78.3,29.8],
       [78.1,34],[76,38.4],[73.6,40.4],[69,41.4]]
stair = [[14.58,20.2],[14.84,16.55],[15.51,13.43],[16.95,11.05],[18.6,9.5],[19.35,7.67],
         [19.61,6.2],[19.47,4.54],[19.3,3.22],[19,-1.55],[18.32,-4.62],*veranda[9:]]
# The terrace fan is 4.18 m in radius. Run the inside edge under its toe.
fan = [[14.07+4.32*cos(.442+t*.048),6.21+4.32*sin(.442+t*.048)] for t in range(-19,20)]
apron = LineString(fan).buffer(.74)
hall = [[-4.92,-2.33],[-7.1,-3.7],[-10.5,-5.15],[-13.4,-4.8],[-17,-3]]
circle = [drive[10],*drive[11:]]
overlook = patch([[66.3,42.6],[77.6,44.2],[89,44.15],[95,42.8],[96.85,40.5],[96.75,31.3],[94.4,29],
                  [89,26.5],[78.5,23.1],[73,19.7],[75.6,28],[75.5,37.1],[70.8,40.1]])
# A rounded entrance to each branch, with narrow stone margins at the court.
entry = unite(ribbon(court,2.12),ribbon(circle,1.96),ribbon(hall,1.76))
walk = unite(entry,ribbon(north,1.91),ribbon(low,1.85),ribbon(stair,.94),apron,overlook)
walk = walk.buffer(.81).buffer(-.81).simplify(.04)
# Stop the lower route at the gate lodge wall.
walk = walk.difference(Polygon(paths['w130708136']))
edge = entry.buffer(.28).difference(walk).intersection(sh.box(-55,-20,-8,0))
plates = ribbon(paths['w234454788'],.84)
south = line(paths['w233466330'])
# Open lawn and beds, taken from the OSM grass outline and the bands of
# low and medium canopy. The shapes meet instead of sitting atop one another.
lawn = patch([[13,11],[19,1],[27,5.9],*paths['w842949650'][20:15:-1],[66,21.4],
              [71.4,22.9],[74.9,29],[73.9,35.3],[70.7,40.3],[64,43],[55,39],[32,25],[16,21]])
east = patch([[16,-16],[21,-10],[26,-8],[40,1.4],[56,13.1],[68,19],[70,23],
              [65,22.2],[57,23.5],[52,22.8],[41,16.7],[28.45,5.92],[22,5.4],[18,3.3],[17,-5]])
west = patch([[-44,-5],[-40,3],[-26,5],[-14,6],[-5,1],[-3,-13],[-7,-19],[-28,-20],[-42,-13]])
inside = patch([[-11,12],[-7,18],[-2,21],[10,23],[16,21],[18,10],[14,8],[7,11],[-1,12]])
border = patch([[-8.4,14],[-2,16.8],[3.4,17],[8,17.5],[11.6,14.8],[15.75,11.1],
                [14.3,8.5],[7,10.2],[-1,11.6],[-7,12]])
slope = patch([[15.6,5.2],[19.2,4.4],[20.5,-3.4],[12.3,-16.3],[8,-15],[11,-7],[14.7,-1]])
grove = patch([[-41,-4],[-36,-3.1],[-29,-3.45],[-19,-6],[-16,-8],[-22,-10.7],[-30,-11.8],[-41,-9]])
corner = patch([[-18,2.4],[-19,8],[-24,8],[-30,4],[-41,3],[-40,1],[-29,.4],[-20,-2]])
southbed = patch([[-15,-6],[-11,-6],[-5,-5],[-1.9,-16.5],[-5,-20],[-10,-17]])
banks = unite(line(north).buffer(5).difference(inside.buffer(.5)).difference(lawn),
              line(low[10:]).buffer(4.7).difference(east).difference(lawn),
              line(stair[10:]).buffer(3.1).difference(west),overlook.buffer(2.1),
              patch([[8,-21],[13,-19],[18,-12],[17,-6],[12,-11],[7,-17]]))
# Metro 2019 lidar along OSM way 113897000 toward the overlook. Between
# 1.85 and 2.75 m from the smoothed line, only 1 of 1,074 returns on the
# right was 0.3–2 m above ground. On the left, 5 of 675 between points
# 13 and 15 were that high, versus 263 of 1,103 elsewhere on that side.
# Single-sided buffers stop at the surveyed sections. Negative is right.
verge = 2.75
right = line(service[10:19]).buffer(-verge, single_sided=True)
left = line(service[13:16]).buffer(verge, single_sided=True)
banks = banks.difference(unite(right, left))
beds = unite(border,slope,east,grove,corner,southbed,banks,
             Point(-47.9,-6.4).buffer(6.75),line(circle).buffer(3)).simplify(.055)
grass = unite(lawn,sh.box(70.7,28,76.4,38.6),west,inside,line(stair).buffer(2.25),line(low[8:]).buffer(verge),
              line(north).buffer(2.48),walk.buffer(.24))
footprint = Polygon([[-12.1,4.4],[-8.8,13.7],[1.9,13.3],[8.4,12.7],[14,9.5],
                     [16.4,3.8],[15,-5.1],[9.8,-15.7],[4,-18],[-2,-18],[-5.6,-7.9],[-5,-2.5],[-10,0]])
used = unite(plates,walk,edge,footprint)
# Clip last so simplifying the planting edges cannot cross back onto the paving.
beds = beds.difference(sh.box(68,28,75.7,38.6)).difference(south.buffer(1.35)).simplify(.055).difference(used)
grass = grass.simplify(.035).difference(unite(used,beds))
assert grass.intersection(walk).area < 1e-6 and beds.intersection(walk).area < 1e-6
shapes = dict(paving=walk, stone=edge, slab=plates.difference(walk), grass=grass, mulch=beds)

# Cut the plan against the same north-east to south-west diagonals used
# by the renderer. Even the outermost coarse triangles use the same grid.
cell = 12600/394
size = cell/survey['fine']['across']
xs = [2986+i*size for i in range(-1534,-1440)]
ys = [-580+j*size for j in range(255,318)]
faces = [Polygon(t) for x in xs for y in ys
         for t in [((x,y),(x+size,y+size),(x,y+size)),((x,y),(x+size,y),(x+size,y+size))]]
tree = sh.STRtree(faces)
def mesh(shape):
    tiles = tree.geometries[tree.query(shape,predicate='intersects')]
    pieces = sh.get_parts(sh.intersection(tiles,shape,grid_size=.001))
    pieces = pieces[sh.area(pieces)>.0001]
    mesh = sh.get_parts(sh.constrained_delaunay_triangles(pieces))
    return sh.get_coordinates(sh.get_exterior_ring(mesh)).reshape(-1,4,2)[:,:3].round(3).tolist()

# Shrub groups are estimates. Keep established trees and the path edges
# clear, with lower flowering plants next to the steps and overlook.
trees = [[-48,-6,10,2],[-34,18,40,2],[-22,15,13,1],[-18,8,7,6],[-16,17,11,2],
         [-8,-16,24,2],[14,-27,17,2],[27,0,21,9],[31,-5,18,7],[40,5,24,9],
         [54,14,7,2],[19,26,6,1],[32,35,31,2],[41,38,39,2],[47,36.5,27,2],
         [61,46,27,2],[71,49,21,2],[80,49,22,1],[88,46,16,7],[99,43,6,6],
         [81,16,22,2],[89,18,24,7],[84,8,17,2],[-36,-18,10,1],
         [-12,30,33,2],[-27,32,26,2],[-29,16,23,2],[-38,20,31,2],[-5,29,22,2],[3,32,29,2],
         [13,37,37,2],[19,35,23,1],[26,33,18,2],[36,40,30,2],[53,42,26,2],
         [66,49,19,1],[75,48,17,2],[92,45,11,1],[91,21,13,7],[94.5,25,10,1],[101,42,7,1],[86,18,18,2],
         [77,14,14,2],[71,12,11,1],[58,18,4.8,2],[63,19.5,5.6,2],
         [50,12,4.4,1],[22,-5,13,7],[14,-23,13,2],[10,-26,14,1],[-5,-31,29,2],
         [-14,-26,31,2],[-39,-19,18,1],[-50,-18,31,2],[-26,-23,17,2]]
shrubs = []
for region, count, scale in [(grove,31,1.18),(corner,23,1.22),(east,93,1.15),(border,38,.66),
                             (slope,17,.67),(southbed,14,.85),(Point(-48,-6.3).buffer(4.9),17,.9),
                             (banks,172,1.02)]:
    x,y,X,Y = region.bounds
    allowed = region.intersection(beds)
    for _ in range(1600):
        if count <= 0: break
        a,b = rand.uniform(x,X),rand.uniform(y,Y)
        r = rand.uniform(.38,1.14)*scale
        p = Point(a,b)
        if a>93 or (a>75 and b<44 and b>25) or not allowed.contains(p): continue
        if any(p.distance(Point(m,n))<r+1.12 for m,n in [(43.87,3.56),(67.65,43.97),(74.81,18.51),(70.86,16.45),(74.81,32.56)]):continue
        if walk.distance(p)<r+.14 or any(hypot(a-i,b-j)<(r+w)*.78 for i,j,w,_ in shrubs): continue
        shrubs.append([round(a,2),round(b,2),round(r,2),round(r*rand.uniform(.88,1.64),2)])
        count -= 1
print(json.dumps(dict(ground={k:mesh(s) for k,s in shapes.items()},shrubs=shrubs,trees=trees,
                      lines=dict(north=north,stair=stair,low=low,court=court),
                      areas={k:round(s.area,1) for k,s in shapes.items()}),separators=(',',':')))
