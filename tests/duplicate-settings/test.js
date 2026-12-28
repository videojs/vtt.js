var assert = require("assert"),
    WebVTT = require("../../lib/vtt.js"),
    VTTCue = require("../../lib/vttcue.js"),
    VTTRegion = require("../../lib/vttregion.js");

function parse(settings, headers) {
  var parser = new WebVTT.Parser(
    { VTTCue: VTTCue, VTTRegion: VTTRegion },
    WebVTT.StringDecoder()
  );
  var result = { cues: [], regions: [], maps: [] };
  parser.oncue = function(cue) { result.cues.push(cue); };
  parser.onregion = function(region) { result.regions.push(region); };
  parser.ontimestampmap = function(map) { result.maps.push(map); };
  parser.onparsingerror = function(error) { throw error; };
  parser.parse("WEBVTT\n" + (headers ? headers + "\n" : "") +
    "\n00:00.000 --> 00:02.000 " + (settings || "") +
    "\nSynthetic caption\n\n");
  parser.flush();
  assert.strictEqual(result.cues.length, 1);
  return result;
}

describe("duplicate settings with zero values", function() {
  it("preserves the first line number", function() {
    assert.strictEqual(parse("line:0 line:9").cues[0].line, 0);
  });

  it("preserves the first position percentage", function() {
    assert.strictEqual(parse("position:0% position:80%").cues[0].position, 0);
  });

  it("preserves the first cue size", function() {
    assert.strictEqual(parse("size:0% size:70%").cues[0].size, 0);
  });

  it("preserves the first zero-valued percentage line", function() {
    var cue = parse("line:0% line:90%").cues[0];
    assert.strictEqual(cue.line, 0);
    assert.strictEqual(cue.snapToLines, false);
  });

  it("keeps the first nonzero settings", function() {
    var cue = parse("line:1 line:9 position:1% position:80% size:2% size:70%").cues[0];
    assert.strictEqual(cue.line, 1);
    assert.strictEqual(cue.position, 1);
    assert.strictEqual(cue.size, 2);
  });

  it("recovers from invalid or empty settings", function() {
    var cue = parse("line:x line:3 position: position:30% size:200% size:40%").cues[0];
    assert.strictEqual(cue.line, 3);
    assert.strictEqual(cue.position, 30);
    assert.strictEqual(cue.size, 40);
  });

  it("preserves a zero-valued region width, lines and anchors", function() {
    var region = parse("", "Region: id=r width=0% width=75% lines=0 lines=4 " +
      "regionanchor=0%,0% regionanchor=20%,30%").regions[0];
    assert.strictEqual(region.width, 0);
    assert.strictEqual(region.lines, 0);
    assert.strictEqual(region.regionAnchorX, 0);
    assert.strictEqual(region.regionAnchorY, 0);
  });

  it("preserves zero-valued HLS timestamp map entries", function() {
    var map = parse("", "X-TIMESTAMP-MAP=LOCAL:00:00.000,LOCAL:00:02.000," +
      "MPEGTS:0,MPEGTS:90000").maps[0];
    assert.strictEqual(map.LOCAL, 0);
    assert.strictEqual(map.MPEGTS, 0);
  });

  it("still recovers from null LOCAL timestamp parse results", function() {
    var map = parse("", "X-TIMESTAMP-MAP=LOCAL:x,LOCAL:00:02.000,MPEGTS:0").maps[0];
    assert.strictEqual(map.LOCAL, 2);
    assert.strictEqual(map.MPEGTS, 0);
    var invalid = parse("", "X-TIMESTAMP-MAP=LOCAL:x,MPEGTS:0").maps[0];
    assert.strictEqual(invalid.LOCAL, null);
  });
});
