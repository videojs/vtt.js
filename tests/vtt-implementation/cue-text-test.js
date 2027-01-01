var assert = require("assert"),
    WebVTT = require("../../lib/vtt.js"),
    VTTCue = require("../../lib/vttcue.js");

describe("cue text separators", function() {
  it("normalizes Unicode separators and preserves literal u2029 text", function() {
    var parser = new WebVTT.Parser({ VTTCue: VTTCue }, WebVTT.StringDecoder()),
        cues = [];

    parser.oncue = function(cue) {
      cues.push(cue.text);
    };
    parser.parse("WEBVTT\n\n00:00.000 --> 00:01.000\nA\u2028B");
    parser.parse("\u2029C u2029 D\u2029E\n\n");
    parser.flush();

    assert.deepEqual(cues, ["A\nB\nC u2029 D\nE"]);
  });
});
